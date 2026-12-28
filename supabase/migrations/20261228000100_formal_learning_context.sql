alter table public.assessments
  add column if not exists learning_platform_used boolean,
  add column if not exists learning_platform_name text,
  add column if not exists learning_platform_help text,
  add column if not exists learning_context_updated_at timestamptz;

create index if not exists assessments_formal_ranking_idx
  on public.assessments (attempt_type, status, user_id, score, question_limit, completed_at)
  where attempt_type = 'formal' and status = 'completed';
