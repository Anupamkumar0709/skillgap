# Deployment Guide

1. Create an isolated Supabase development project or branch.
2. Apply migrations sequentially from `supabase/migrations`. For an existing installation that already has the profiles, survey, assessment, and question tables, apply `20261205000100_research_enhancement.sql`, `20261225000100_assessment_benchmarks.sql`, and `20261226000100_versioned_question_banks.sql`.
3. Verify existing row counts, foreign keys, RLS policies, and first-attempt backfill.
4. Configure placeholders from `.env.example`.
5. Run `npm ci`.
6. Run `npm run lint`.
7. Run `npx tsc --noEmit`.
8. Run `npm run build`.
9. Run `npm test` and `npm run validate:question-bank` when the private local banks are available.
10. Obtain separate approval before applying migrations, activating the formal instrument, or exporting data to production.

Do not seed synthetic student data into a genuine research environment.
Keep both question-bank JSON files and the service-role key out of Git. The seed script creates a pending formal draft and a separate practice bank; it does not activate the formal instrument.

## Fixing `column assessments.attempt_type does not exist`

This error means the running application is newer than the connected Supabase schema. In the Supabase Dashboard, open **SQL Editor**, create a query, paste the complete contents of `supabase/migrations/20261205000100_research_enhancement.sql`, and run it against the project configured in `.env.local`. This migration only adds columns, indexes, a helper function, policies, and a backfill; it does not drop existing tables. Do not rerun the older `20261027000100_research_assessment.sql` on an existing database because it contains table drops.

After the query succeeds, restart the Next.js dev server and retry the assessment. Do not share the `.env.local` contents or service-role key.
