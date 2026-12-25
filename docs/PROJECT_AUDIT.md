# Project Audit

## Audit baseline

- Repository status at audit: master branch with pre-existing modified and untracked application files.
- Initial lint: passed.
- Initial production build: application compiled and completed TypeScript collection, then stopped because Next.js 16.4.3 is affected by a known security vulnerability.
- Initial `.env.local`: present and ignored by Git. It contains Supabase URL and credential values. Actual values are not recorded here. Rotate the service-role key if it was shared or exposed outside the deployment environment.

## Existing features verified

- Supabase authentication, consent, profiles, and role-based student/admin routes.
- Digital learning usage survey.
- Group A/Group B classification.
- Three MCQ modes: 10, 20, and 50 questions.
- Five competency categories and server-side scoring.
- Student results and assessment history.
- Research administrator overview and CSV export.
- Additive Supabase migrations and RLS policies.

## Confirmed deficiencies

1. Assessment selection was random and could be unbalanced across competencies.
2. Practice and formal attempts were not separated.
3. The original 50-question migration used destructive `drop table` statements and should not be reused on a data-bearing environment.
4. The survey was limited to eight platform-use items and omitted academic background, certification credibility, career preparedness, legal awareness, and barriers.
5. The administrator dashboard did not consistently enforce first-eligible-formal-attempt selection.
6. CSV export did not explicitly exclude formula injection, and not every export field was research-specific.
7. Student, researcher, and administrator roles existed only as `student` and `admin`; no separate researcher role was implemented.
8. Statistical calculations were limited to simple means and medians.
9. Question history and instrument versioning were not complete.
10. The assessment categories use implementation names that require stable mapping to the official P102 labels.

## Implemented improvements

- Comprehensive six-section save-and-resume survey questionnaire.
- Explicit P102 survey methodology version.
- Additive migration for academic variables, survey JSON sections, certification, legal awareness, barriers, assessment attempt type, instrument version, and primary attempt flags.
- Backfill of the first completed formal attempt per participant.
- Balanced 2/4/10-question category selection for 10/20/50-question modes.
- Centralized descriptive and correlation/difference statistical helpers.
- Formula-injection protection for CSV exports.
- Pseudonymous, primary-formal-attempt CSV export.
- `.env.example` placeholders.

## Remaining blockers

- Supabase migrations are not applied to the production database by this implementation.
- Expert review, pilot testing, institutional ethics approval, and genuine participant recruitment remain external academic responsibilities.
- Certificate legitimacy cannot be asserted from self-report data.
- Statistical significance and effect-size claims require sufficiently large, methodologically eligible datasets.
- The Next.js security upgrade requires an explicit worktree choice and separate execution.
