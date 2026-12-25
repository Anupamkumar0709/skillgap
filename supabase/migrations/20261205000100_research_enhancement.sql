alter table public.profiles
  add column if not exists department text,
  add column if not exists academic_year smallint,
  add column if not exists previous_internship boolean,
  add column if not exists previous_professional_training boolean,
  add column if not exists digital_learning_exposure boolean,
  add column if not exists pseudonymous_participant_code text;

create unique index if not exists profiles_pseudonymous_code_idx
  on public.profiles (pseudonymous_participant_code)
  where pseudonymous_participant_code is not null;

alter table public.survey_responses
  add column if not exists academic_background jsonb not null default '{}'::jsonb,
  add column if not exists learning_behaviour jsonb not null default '{}'::jsonb,
  add column if not exists career_preparedness jsonb not null default '{}'::jsonb,
  add column if not exists certification jsonb not null default '{}'::jsonb,
  add column if not exists legal_awareness jsonb not null default '{}'::jsonb,
  add column if not exists barriers jsonb not null default '{}'::jsonb,
  add column if not exists primary_platform text,
  add column if not exists course_subject_categories text[] not null default '{}',
  add column if not exists preferred_learning_format text,
  add column if not exists methodology_version text not null default 'P102-SURVEY-2026-01',
  add column if not exists updated_at timestamptz not null default now();

alter table public.research_groups
  add column if not exists subgroup text,
  add column if not exists methodology_version text not null default 'P102-GROUP-2026-01',
  add column if not exists classified_at timestamptz not null default now();

alter table public.assessments
  add column if not exists attempt_type text not null default 'practice'
    check (attempt_type in ('practice', 'formal')),
  add column if not exists instrument_version text not null default 'P102-MCQ-2026-01',
  add column if not exists is_primary_research_attempt boolean not null default false;

alter table public.mcq_questions
  add column if not exists instrument_version text not null default 'P102-MCQ-2026-01',
  add column if not exists difficulty text,
  add column if not exists status text not null default 'active'
    check (status in ('draft', 'active', 'archived')),
  add column if not exists review_status text not null default 'pending'
    check (review_status in ('pending', 'expert_reviewed', 'pilot_tested'));

create index if not exists assessments_user_primary_idx
  on public.assessments (user_id, status, attempt_type, is_primary_research_attempt, completed_at);
create index if not exists survey_responses_updated_idx
  on public.survey_responses (updated_at);
create index if not exists mcq_questions_status_version_idx
  on public.mcq_questions (instrument_version, status, category);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Admins can read all research profiles" on public.profiles;
create policy "Admins can read all research profiles" on public.profiles
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can read all survey responses" on public.survey_responses;
create policy "Admins can read all survey responses" on public.survey_responses
  for select to authenticated using (public.is_admin());

drop policy if exists "Admins can read all assessments" on public.assessments;
create policy "Admins can read all assessments" on public.assessments
  for select to authenticated using (public.is_admin());

with ranked as (
  select id,
         row_number() over (
           partition by user_id
           order by completed_at asc nulls last, started_at asc, id asc
         ) as attempt_rank
  from public.assessments
  where status = 'completed'
    and attempt_type = 'formal'
)
update public.assessments a
set is_primary_research_attempt = (ranked.attempt_rank = 1)
from ranked
where a.id = ranked.id;
