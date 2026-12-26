# P102 Requirement Traceability

| Requirement | Implementation | Routes/files | Status | Limitation |
|---|---|---|---|---|
| Research groups | Group A/B and subgroup classification | `app/actions/survey.ts`, migration | Implemented | No retroactive methodology changes |
| Comprehensive survey | Seven application sections | `components/DigitalLearningSurvey.tsx` | Implemented | Expert validation pending |
| Balanced assessment | Versioned 50-item bank, 10 per competency, difficulty/rationale metadata, randomized questions/options | `app/assessment/page.tsx`, `lib/assessment-question-bank.mjs`, versioned-bank migration | Implemented | Formal draft remains gated on academic approval |
| Practice/formal attempts | Separate bank types, approval-gated formal attempts, server scoring using saved option mapping | Assessment routes/actions, migration | Implemented | Staging migration and academic review pending |
| Career preparedness | Separate Likert JSON section | Survey component/action | Implemented | Not objective performance |
| Certification credibility | Separate possession/verification fields | Survey component/action | Implemented | Cannot verify issuer automatically |
| Legal awareness | Dedicated Likert section | Survey component/action | Implemented | Requires institutional review |
| Statistical analysis | Centralized helper module | `lib/statistics.ts` | Implemented | Formal test suite pending |
| Pseudonymous export | Participant codes and formula protection | `app/admin/export/route.ts` | Implemented | Export authorization is admin-only |
| Privacy and consent | Consent workflow and RLS | `app/actions/consent.ts`, migrations | Implemented | Institutional policy review pending |
| Documentation | Audit and P102 documentation set | `docs/` | Implemented | Academic evidence remains external |
