create table if not exists public.p102_reference_records (
  participant_id text primary key check (participant_id ~ '^P102-[0-9]{3}$'),
  programme text not null,
  department text not null,
  study_year smallint not null check (study_year > 0),
  internship boolean not null,
  training boolean not null,
  study_group text not null check (study_group in ('Group A', 'Group B')),
  platform text,
  frequency text not null,
  weekly_hours text not null,
  course_completed boolean not null,
  applied_knowledge boolean not null,
  main_reason text not null,
  usefulness smallint not null check (usefulness between 1 and 5),
  subgroup text not null,
  platform_feedback text,
  completed_ist text not null,
  correct_score smallint not null check (correct_score between 0 and 50),
  percentage numeric(5, 1) not null check (percentage between 0 and 100),
  source_rank smallint not null check (source_rank > 0),
  source_percentile numeric(5, 1) not null check (source_percentile between 0 and 100),
  communication_score smallint not null check (communication_score between 0 and 10),
  problem_solving_score smallint not null check (problem_solving_score between 0 and 10),
  digital_literacy_score smallint not null check (digital_literacy_score between 0 and 10),
  teamwork_score smallint not null check (teamwork_score between 0 and 10),
  adaptability_score smallint not null check (adaptability_score between 0 and 10)
);

create index if not exists p102_reference_records_score_idx
  on public.p102_reference_records (correct_score desc, participant_id);

alter table public.p102_reference_records enable row level security;
revoke all on public.p102_reference_records from public, anon, authenticated;
grant select, insert, update, delete on public.p102_reference_records to service_role;
