create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  program text,
  year_of_study smallint check (year_of_study between 1 and 5),
  role text not null default 'student' check (role in ('student', 'admin')),
  consent_given boolean not null default false,
  consent_given_at timestamptz,
  consent_version text,
  created_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills (id) on delete cascade,
  question_text text not null,
  is_reverse_scored boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (skill_id, question_text)
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.user_responses (
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  response_value smallint not null check (response_value between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (assessment_id, question_id)
);

create table if not exists public.user_skill_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete restrict,
  score numeric(3, 2) not null check (score between 1 and 5),
  created_at timestamptz not null default now(),
  unique (user_id, assessment_id, skill_id)
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills (id) on delete cascade,
  title text not null,
  platform text,
  url text,
  credibility_rating numeric(2, 1) check (credibility_rating between 0 and 5),
  credibility_note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.assessment_recommendations (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (assessment_id, course_id)
);

create index if not exists questions_skill_active_idx on public.questions (skill_id, is_active);
create index if not exists assessments_user_status_idx on public.assessments (user_id, status);
create index if not exists user_responses_question_idx on public.user_responses (question_id);
create index if not exists user_skill_scores_assessment_idx on public.user_skill_scores (assessment_id, user_id);
create index if not exists courses_skill_credibility_idx on public.courses (skill_id, credibility_rating desc);
create index if not exists recommendations_user_assessment_idx on public.assessment_recommendations (user_id, assessment_id);

alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.questions enable row level security;
alter table public.assessments enable row level security;
alter table public.user_responses enable row level security;
alter table public.user_skill_scores enable row level security;
alter table public.courses enable row level security;
alter table public.assessment_recommendations enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users can update their own consent" on public.profiles;
create policy "Users can update their own consent" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Authenticated users can read skills" on public.skills;
create policy "Authenticated users can read skills" on public.skills
  for select to authenticated using (true);
drop policy if exists "Authenticated users can read active questions" on public.questions;
create policy "Authenticated users can read active questions" on public.questions
  for select to authenticated using (is_active);
drop policy if exists "Authenticated users can read active courses" on public.courses;
create policy "Authenticated users can read active courses" on public.courses
  for select to authenticated using (is_active);

drop policy if exists "Users can view their own assessments" on public.assessments;
create policy "Users can view their own assessments" on public.assessments
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Consenting users can create assessments" on public.assessments;
create policy "Consenting users can create assessments" on public.assessments
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.consent_given
    )
  );
drop policy if exists "Users can update their own assessments" on public.assessments;
create policy "Users can update their own assessments" on public.assessments
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can view responses to their assessments" on public.user_responses;
create policy "Users can view responses to their assessments" on public.user_responses
  for select to authenticated using (
    exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.user_id = (select auth.uid())
    )
  );
drop policy if exists "Users can save responses to in-progress assessments" on public.user_responses;
create policy "Users can save responses to in-progress assessments" on public.user_responses
  for insert to authenticated with check (
    exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.user_id = (select auth.uid()) and a.status = 'in_progress'
    )
  );
drop policy if exists "Users can update responses to in-progress assessments" on public.user_responses;
create policy "Users can update responses to in-progress assessments" on public.user_responses
  for update to authenticated using (
    exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.user_id = (select auth.uid()) and a.status = 'in_progress'
    )
  ) with check (
    exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.user_id = (select auth.uid()) and a.status = 'in_progress'
    )
  );

drop policy if exists "Users can view their own skill scores" on public.user_skill_scores;
create policy "Users can view their own skill scores" on public.user_skill_scores
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can create their own skill scores" on public.user_skill_scores;
create policy "Users can create their own skill scores" on public.user_skill_scores
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users can update their own skill scores" on public.user_skill_scores;
create policy "Users can update their own skill scores" on public.user_skill_scores
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can view their own recommendations" on public.assessment_recommendations;
create policy "Users can view their own recommendations" on public.assessment_recommendations
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can create recommendations for their assessments" on public.assessment_recommendations;
create policy "Users can create recommendations for their assessments" on public.assessment_recommendations
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.assessments a
      where a.id = assessment_id and a.user_id = (select auth.uid())
    )
  );
drop policy if exists "Users can update recommendations for their assessments" on public.assessment_recommendations;
create policy "Users can update recommendations for their assessments" on public.assessment_recommendations
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select on public.profiles, public.skills, public.questions, public.courses,
  public.assessments, public.user_responses, public.user_skill_scores,
  public.assessment_recommendations to authenticated;
grant update (consent_given, consent_given_at, consent_version) on public.profiles to authenticated;
grant insert, update on public.assessments, public.user_responses,
  public.user_skill_scores, public.assessment_recommendations to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, program, year_of_study)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.email,
    new.raw_user_meta_data ->> 'program',
    case
      when (new.raw_user_meta_data ->> 'year_of_study') ~ '^[1-5]$'
        then (new.raw_user_meta_data ->> 'year_of_study')::smallint
      else null
    end
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

insert into public.profiles (id, full_name, email, program, year_of_study)
select
  users.id,
  users.raw_user_meta_data ->> 'full_name',
  users.email,
  users.raw_user_meta_data ->> 'program',
  case
    when (users.raw_user_meta_data ->> 'year_of_study') ~ '^[1-5]$'
      then (users.raw_user_meta_data ->> 'year_of_study')::smallint
    else null
  end
from auth.users as users
on conflict (id) do nothing;

insert into public.skills (name, description) values
  ('Communication', 'Expressing ideas clearly and listening effectively.'),
  ('Problem Solving', 'Analyzing challenges and choosing evidence-based responses.'),
  ('Digital Literacy', 'Using digital tools and evaluating online information.'),
  ('Teamwork', 'Collaborating constructively toward shared outcomes.'),
  ('Adaptability', 'Responding productively to change and unfamiliar situations.')
on conflict (name) do nothing;

insert into public.questions (skill_id, question_text, is_reverse_scored)
select skills.id, seed.question_text, seed.is_reverse_scored
from (values
  ('Communication', 'I can explain complex ideas in a clear and organized way.', false),
  ('Communication', 'I listen carefully and respond to the perspectives of others.', false),
  ('Communication', 'I find it difficult to express my ideas clearly in writing.', true),
  ('Problem Solving', 'I break unfamiliar problems into manageable steps.', false),
  ('Problem Solving', 'I use evidence to compare possible solutions before choosing one.', false),
  ('Problem Solving', 'When a solution fails, I can identify what to try differently.', false),
  ('Digital Literacy', 'I can learn to use new digital tools for a task or project.', false),
  ('Digital Literacy', 'I check the reliability of information I find online.', false),
  ('Digital Literacy', 'I can organize digital information and files effectively.', false),
  ('Teamwork', 'I contribute reliably to shared tasks and group goals.', false),
  ('Teamwork', 'I invite and consider viewpoints that differ from my own.', false),
  ('Teamwork', 'I give and receive constructive feedback respectfully.', false),
  ('Adaptability', 'I can adjust my approach when priorities or requirements change.', false),
  ('Adaptability', 'I stay willing to learn when a task is unfamiliar.', false),
  ('Adaptability', 'I struggle to stay productive when plans change unexpectedly.', true)
) as seed(skill_name, question_text, is_reverse_scored)
join public.skills on skills.name = seed.skill_name
on conflict (skill_id, question_text) do nothing;

create or replace function public.admin_skill_gap_summary()
returns table (skill_name text, average_score numeric, student_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) then
    raise exception using errcode = '42501', message = 'Admin access required';
  end if;

  return query
  select s.name, round(avg(scores.score)::numeric, 2), count(distinct scores.user_id)
  from public.user_skill_scores scores
  join public.skills s on s.id = scores.skill_id
  join public.assessments a on a.id = scores.assessment_id and a.status = 'completed'
  group by s.name
  order by s.name;
end;
$$;

revoke all on function public.admin_skill_gap_summary() from public, anon;
grant execute on function public.admin_skill_gap_summary() to authenticated;

notify pgrst, 'reload schema';