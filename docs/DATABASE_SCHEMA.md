# Database Schema

## Existing core entities

- `auth.users`: Supabase authentication records.
- `profiles`: participant profile, role, consent, academic variables.
- `survey_responses`: current research survey and versioned JSON sections.
- `research_groups`: Group A/Group B and optional subgroups.
- `assessments`: assessment status, score, category scores, question set, and attempt metadata.
- `mcq_questions`: active question bank and answer key.
- `mcq_responses`: participant response and server-calculated correctness.

## Enhancement migration

`20261205000100_research_enhancement.sql` is additive and includes:

- Optional academic and participant pseudonym fields.
- Structured survey JSON fields for behaviour, preparedness, certification, legal awareness, and barriers.
- Assessment attempt type, instrument version, and primary-attempt flag.
- Question instrument and review metadata.
- A backfill marking the first completed formal attempt as primary.
- Additional indexes and administrator read policies.

## Safety

Do not apply migrations directly to production. Test them on an isolated Supabase database, verify existing row counts and foreign keys, and retain a database snapshot. The migration contains no destructive table drops or data deletion.
