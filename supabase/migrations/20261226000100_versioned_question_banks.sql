alter table public.mcq_questions
  add column if not exists bank_type text not null default 'formal'
    check (bank_type in ('formal', 'practice')),
  add column if not exists question_number smallint,
  add column if not exists skill_tag text,
  add column if not exists rationale text;

alter table public.assessments
  add column if not exists option_orders jsonb not null default '{}'::jsonb
    check (jsonb_typeof(option_orders) = 'object');

create table if not exists public.assessment_instruments (
  version text primary key,
  title text not null,
  bank_type text not null check (bank_type in ('formal', 'practice')),
  status text not null check (status in ('draft', 'active', 'archived')),
  review_status text not null check (review_status in ('pending', 'expert_reviewed', 'pilot_tested')),
  content_hash text,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null
);

create index if not exists assessment_instruments_type_status_idx
  on public.assessment_instruments (bank_type, status, review_status);
create unique index if not exists mcq_questions_version_number_idx
  on public.mcq_questions (instrument_version, question_number)
  where question_number is not null;

alter table public.assessment_instruments enable row level security;
revoke all on public.assessment_instruments from anon, authenticated;
grant select, insert, update on public.assessment_instruments to service_role;
grant select, insert, update on public.mcq_questions to service_role;

insert into public.assessment_instruments (version, title, bank_type, status, review_status)
select distinct instrument_version,
       'Legacy formal assessment',
       'formal',
       'active',
       'pending'
from public.mcq_questions
on conflict (version) do nothing;

insert into public.assessment_instruments (version, title, bank_type, status, review_status)
values (
  'P102-PRACTICE-LEGACY-2026-01',
  'Practice questions from the pre-versioned bank',
  'practice',
  'active',
  'pending'
)
on conflict (version) do nothing;

insert into public.mcq_questions (
  id,
  category,
  question_text,
  option_a,
  option_b,
  option_c,
  option_d,
  correct_option,
  instrument_version,
  difficulty,
  status,
  review_status,
  bank_type,
  question_number,
  rationale
)
select gen_random_uuid(),
       source.category,
       source.question_text,
       source.option_a,
       source.option_b,
       source.option_c,
       source.option_d,
       source.correct_option,
       'P102-PRACTICE-LEGACY-2026-01',
       source.difficulty,
       'active',
       'pending',
       'practice',
       source.question_number,
       source.rationale
from public.mcq_questions source
where source.instrument_version = 'P102-MCQ-2026-01'
  and source.bank_type = 'formal'
  and not exists (
    select 1
    from public.mcq_questions practice
    where practice.instrument_version = 'P102-PRACTICE-LEGACY-2026-01'
      and practice.bank_type = 'practice'
      and practice.category = source.category
      and practice.question_text = source.question_text
  );

create or replace view public.mcq_question_options as
select question.id,
       question.category,
       question.question_text,
       question.option_a,
       question.option_b,
       question.option_c,
       question.option_d
from public.mcq_questions question
join public.assessment_instruments instrument
  on instrument.version = question.instrument_version
 and instrument.bank_type = question.bank_type
where question.status = 'active'
  and (
    (instrument.bank_type = 'practice' and instrument.status = 'active')
    or (
      instrument.bank_type = 'formal'
      and instrument.status = 'active'
      and instrument.review_status = 'expert_reviewed'
    )
  );

revoke all on public.mcq_questions from anon, authenticated;
revoke all on public.mcq_question_options from anon;
grant select on public.mcq_question_options to authenticated;

create or replace function public.activate_assessment_instrument(instrument_version_input text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.assessment_instruments%rowtype;
  question_count integer;
  category_count integer;
  invalid_question_count integer;
  easy_count integer;
  medium_count integer;
  difficult_count integer;
  answer_a_count integer;
  answer_b_count integer;
  answer_c_count integer;
  answer_d_count integer;
  correct_length_average numeric;
  distractor_length_average numeric;
  longest_answer_count integer;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can approve an assessment instrument.';
  end if;

  select * into target
  from public.assessment_instruments
  where version = instrument_version_input
  for update;

  if not found
    or target.bank_type <> 'formal'
    or target.status <> 'draft'
    or target.review_status <> 'pending'
    or target.content_hash is null
  then
    raise exception 'Only a pending formal draft can be approved.';
  end if;

  select count(*)::integer,
         count(distinct category)::integer,
         count(*) filter (
           where nullif(btrim(rationale), '') is null
             or nullif(btrim(question_text), '') is null
             or nullif(btrim(skill_tag), '') is null
             or nullif(btrim(option_a), '') is null
             or nullif(btrim(option_b), '') is null
             or nullif(btrim(option_c), '') is null
             or nullif(btrim(option_d), '') is null
         )::integer,
         count(*) filter (where difficulty = 'easy')::integer,
         count(*) filter (where difficulty = 'medium')::integer,
         count(*) filter (where difficulty = 'difficult')::integer,
         count(*) filter (where correct_option = 'A')::integer,
         count(*) filter (where correct_option = 'B')::integer,
         count(*) filter (where correct_option = 'C')::integer,
         count(*) filter (where correct_option = 'D')::integer
  into question_count,
       category_count,
       invalid_question_count,
       easy_count,
       medium_count,
       difficult_count,
       answer_a_count,
       answer_b_count,
       answer_c_count,
       answer_d_count
  from public.mcq_questions
  where instrument_version = instrument_version_input
    and bank_type = 'formal';

  if question_count <> 50
    or category_count <> 5
    or invalid_question_count <> 0
    or easy_count <> 15
    or medium_count <> 20
    or difficult_count <> 15
    or exists (
      select 1 from public.mcq_questions
      where instrument_version = instrument_version_input
        and bank_type = 'formal'
      group by category
      having count(*) <> 10
    )
  then
    raise exception 'The formal draft must have 50 complete questions, 10 per competency, and difficulty counts 15/20/15.';
  end if;

  if least(answer_a_count, answer_b_count, answer_c_count, answer_d_count) < 10
    or greatest(answer_a_count, answer_b_count, answer_c_count, answer_d_count) > 15
    or greatest(answer_a_count, answer_b_count, answer_c_count, answer_d_count)
       - least(answer_a_count, answer_b_count, answer_c_count, answer_d_count) > 4
  then
    raise exception 'The correct-answer positions are imbalanced.';
  end if;

  with answer_lengths as (
    select
      case correct_option
        when 'A' then length(option_a)
        when 'B' then length(option_b)
        when 'C' then length(option_c)
        else length(option_d)
      end as correct_length,
      greatest(
        case when correct_option <> 'A' then length(option_a) else 0 end,
        case when correct_option <> 'B' then length(option_b) else 0 end,
        case when correct_option <> 'C' then length(option_c) else 0 end,
        case when correct_option <> 'D' then length(option_d) else 0 end
      ) as longest_distractor_length,
      (
        length(option_a) + length(option_b) + length(option_c) + length(option_d)
        - case correct_option
            when 'A' then length(option_a)
            when 'B' then length(option_b)
            when 'C' then length(option_c)
            else length(option_d)
          end
      ) / 3.0 as mean_distractor_length
    from public.mcq_questions
    where instrument_version = instrument_version_input
      and bank_type = 'formal'
  )
  select avg(correct_length),
         avg(mean_distractor_length),
         count(*) filter (where correct_length > longest_distractor_length)::integer
  into correct_length_average, distractor_length_average, longest_answer_count
  from answer_lengths;

  if distractor_length_average = 0
    or correct_length_average / distractor_length_average not between 0.8 and 1.25
    or longest_answer_count > 30
  then
    raise exception 'The formal draft has answer-length bias.';
  end if;

  update public.assessment_instruments
  set status = 'archived'
  where bank_type = 'formal'
    and status = 'active'
    and version <> instrument_version_input;

  update public.mcq_questions
  set status = 'archived'
  where bank_type = 'formal'
    and status = 'active'
    and instrument_version <> instrument_version_input;

  update public.assessment_instruments
  set status = 'active',
      review_status = 'expert_reviewed',
      approved_at = now(),
      approved_by = auth.uid()
  where version = instrument_version_input;

  update public.mcq_questions
  set status = 'active',
      review_status = 'expert_reviewed'
  where instrument_version = instrument_version_input
    and bank_type = 'formal';
end;
$$;

revoke all on function public.activate_assessment_instrument(text) from public, anon;
grant execute on function public.activate_assessment_instrument(text) to authenticated;
