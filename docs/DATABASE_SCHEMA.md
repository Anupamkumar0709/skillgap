# Database Schema

## Existing core entities

- `auth.users`: Supabase authentication records.
- `profiles`: participant profile, role, consent, academic variables.
- `survey_responses`: current research survey and versioned JSON sections.
- `research_groups`: Group A/Group B and optional subgroups.
- `assessment_instruments`: versioned formal/practice bank metadata and explicit approval state.
- `assessments`: assessment status, score, category scores, question set, option-order snapshot, and attempt metadata.
- `mcq_questions`: versioned formal/practice question text, difficulty, skill tag, rationale, and server-only answer key.
- `mcq_responses`: participant response and server-calculated correctness.
- `p102_reference_records`: imported, de-identified P102 assessment and survey records used for reference-cohort rankings and comparisons.

## Enhancement migration

`20261205000100_research_enhancement.sql` is additive and includes:

- Optional academic and participant pseudonym fields.
- Structured survey JSON fields for behaviour, preparedness, certification, legal awareness, and barriers.
- Assessment attempt type, instrument version, and primary-attempt flag.
- Question instrument and review metadata.
- A backfill marking the first completed formal attempt as primary.
- Additional indexes and administrator read policies.

## Versioned question banks

`20261226000100_versioned_question_banks.sql` adds the instrument registry, private rationale/skill fields, explicit formal/practice bank type, and a per-attempt option-order snapshot. It clones the existing question bank into a separate practice version when those legacy rows exist. The updated seed script can also populate an empty practice bank from the local legacy practice source and the revised formal draft from its local source.

The formal P102 draft is not eligible for participant use until an administrator confirms academic approval and expert review. That activation is atomic and validates the bank structure, difficulty mix, answer-position balance, and answer-length bias. Correct keys and rationales are excluded from the student question view and are loaded for a participant only after their attempt is complete.

## Safety

Do not apply migrations directly to production. Test them on an isolated Supabase database, verify existing row counts and foreign keys, and retain a database snapshot. The new migration is additive and does not delete existing questions or assessment records. Keep `SkillGap-P102-Questions.json` and `SkillGap-P102-Practice-Questions.json` local and out of Git.

The P102 reference-record migration stores the supplied CSV's assessment, category, and learning-context fields. Row-level security is enabled and browser roles have no table privileges; the service role is used only by the server-side import and results page. Import the CSV using `scripts/seed-p102-reference-records.mjs` after applying the migration.
