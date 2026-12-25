create or replace function public.get_assessment_benchmark(assessment_id_input uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with formal_attempts as (
    select
      a.id,
      a.user_id,
      a.completed_at,
      (a.score::numeric / nullif(a.question_limit, 0)) * 100 as percentage
    from public.assessments a
    where a.status = 'completed'
      and a.attempt_type = 'formal'
      and a.score is not null
      and a.question_limit > 0
  ),
  ranked as (
    select *,
      row_number() over (
        order by percentage desc, completed_at asc nulls last, id asc
      ) as rank_number
    from formal_attempts
  ),
  current_attempt as (
    select * from ranked where id = assessment_id_input
  )
  select jsonb_build_object(
    'participant_count',
      (select count(*) from formal_attempts),
    'average_percentage',
      (select round(avg(percentage)::numeric, 1) from formal_attempts),
    'highest_percentage',
      (select round(max(percentage)::numeric, 1) from formal_attempts),
    'your_rank',
      (select rank_number from current_attempt),
    'your_percentile',
      (select round(
        100 * (count(*) filter (where f.percentage <= c.percentage)::numeric
          / nullif((select count(*) from formal_attempts), 0)),
        1
      )
      from formal_attempts f
      cross join current_attempt c),
    'top_candidates',
      coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'anonymous_id',
              coalesce(
                nullif(p.pseudonymous_participant_code, ''),
                'Participant-' || upper(substr(r.user_id::text, 1, 6))
              ),
            'percentage',
              round(r.percentage::numeric, 1)
          )
          order by r.rank_number
        )
        from ranked r
        left join public.profiles p on p.id = r.user_id
        where r.rank_number <= 5
      ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_assessment_benchmark(uuid) from public, anon;
grant execute on function public.get_assessment_benchmark(uuid) to authenticated;
