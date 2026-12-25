drop table if exists public.assessment_recommendations cascade;
drop table if exists public.user_skill_scores cascade;
drop table if exists public.user_responses cascade;
drop table if exists public.courses cascade;
drop table if exists public.questions cascade;
drop table if exists public.skills cascade;

alter table public.assessments
  add column if not exists score smallint check (score between 0 and 50),
  add column if not exists category_scores jsonb not null default '{}'::jsonb;

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  uses_platforms boolean not null,
  platforms text[] not null default '{}',
  frequency text not null,
  hours_per_week text not null,
  completed_course boolean not null,
  applied_knowledge boolean not null,
  main_reason text not null,
  perceived_usefulness smallint not null check (perceived_usefulness between 1 and 5),
  created_at timestamptz not null default now()
);

create table if not exists public.mcq_questions (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  question_text text not null,
  option_a text not null,
  option_b text not null,
  option_c text not null,
  option_d text not null,
  correct_option text not null check (correct_option in ('A', 'B', 'C', 'D')),
  created_at timestamptz not null default now()
);

create table if not exists public.mcq_responses (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.mcq_questions (id) on delete restrict,
  selected_option text not null check (selected_option in ('A', 'B', 'C', 'D')),
  is_correct boolean not null,
  created_at timestamptz not null default now(),
  unique (assessment_id, question_id)
);

create table if not exists public.research_groups (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  group_type text not null check (group_type in ('Group A', 'Group B')),
  created_at timestamptz not null default now()
);

create index if not exists mcq_questions_category_idx on public.mcq_questions (category, id);
create index if not exists mcq_responses_user_assessment_idx on public.mcq_responses (user_id, assessment_id);
create index if not exists assessments_completed_score_idx on public.assessments (status, score);

create or replace view public.mcq_question_options as
  select id, category, question_text, option_a, option_b, option_c, option_d
  from public.mcq_questions;

alter table public.survey_responses enable row level security;
alter table public.mcq_questions enable row level security;
alter table public.mcq_responses enable row level security;
alter table public.research_groups enable row level security;

drop policy if exists "Users can read their own survey response" on public.survey_responses;
create policy "Users can read their own survey response" on public.survey_responses
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can read their own research group" on public.research_groups;
create policy "Users can read their own research group" on public.research_groups
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users can update their own assessments" on public.assessments;
drop policy if exists "Consenting users can create assessments" on public.assessments;
create policy "Consenting users can create in-progress assessments" on public.assessments
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and status = 'in_progress'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.consent_given
    )
  );

drop policy if exists "Users can read their own MCQ responses" on public.mcq_responses;
create policy "Users can read their own MCQ responses" on public.mcq_responses
  for select to authenticated using (user_id = (select auth.uid()));

grant select on public.survey_responses, public.research_groups to authenticated;
grant select on public.mcq_responses to authenticated;
grant select on public.mcq_question_options to authenticated;
revoke insert, update on public.assessments from authenticated;
grant select on public.assessments to authenticated;
grant insert (user_id, status) on public.assessments to authenticated;
revoke all on public.mcq_questions from anon, authenticated;
revoke all on public.mcq_question_options from anon;