# Changelog

## Unreleased

- Expanded the P102 survey with academic, learning, career, certification, legal, and barrier sections.
- Added save-and-resume browser drafts.
- Added balanced competency selection for 10/20/50-question assessments.
- Added formal/practice attempt metadata and first-formal-attempt primary flags.
- Added additive research enhancement migration.
- Added centralized descriptive, correlation, and Welch comparison helpers.
- Restricted CSV research export to primary formal attempts and pseudonymous identifiers.
- Added formula-injection protection to CSV export.
- Added `.env.example` and P102 documentation.
- Bypassed Supabase session checks on public login, signup, and confirmation routes; kept protected route checks in place.
- Removed the duplicate administrator role lookup in Proxy; admin pages and exports retain server-side authorization.
- Parallelized independent dashboard and assessment prerequisite queries.
- Added route-level loading feedback for navigation and assessment setup.
