# Data Dictionary

| Field | Meaning |
|---|---|
| `participant_code` | Pseudonymous export identifier, not an authentication or student identifier. |
| `group_type` | Group A (reported platform use) or Group B (no reported platform use). |
| `uses_platforms` | Participant reported digital learning platform usage. |
| `platforms` | Multi-selection of used platforms. |
| `frequency` | Reported platform use frequency. |
| `hours_per_week` | Reported average weekly learning time. |
| `primary_platform` | Participant-selected main platform. |
| `career_preparedness` | JSON Likert responses; self-reported confidence, not assessed workplace performance. |
| `certification` | JSON certificate possession, issuer, verification, and credibility-awareness responses. |
| `legal_awareness` | JSON legal-policy awareness perceptions, not validated legal knowledge or legal advice. |
| `barriers` | JSON barriers for users and non-users. |
| `attempt_type` | `formal` or `practice`. |
| `instrument_version` | Version identifier for the assessment instrument. |
| `bank_type` | Separates formal research questions from the practice-only bank. |
| `question_number` | Stable item number within a versioned instrument. |
| `option_orders` | Server-stored mapping from displayed option letters to source letters for an attempt. |
| `difficulty` | Draft item difficulty estimate; pilot data is still required. |
| `rationale` | Server-only explanation, shown to the participant only after completion. |
| `correct_option` | Server-only source answer key; never included in the student question view. |
| `is_primary_research_attempt` | Whether this is the first eligible formal attempt used by primary analysis. |
| `score` | Server-calculated number correct. |
| `category_scores` | Correct and total values by competency category. |
