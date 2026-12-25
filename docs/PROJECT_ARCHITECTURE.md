# Project Architecture

```mermaid
flowchart TD
  A[Student browser] --> B[Next.js proxy and routes]
  B --> C[Supabase Auth]
  B --> D[Server actions]
  D --> E[Supabase PostgreSQL]
  F[Authorized admin] --> B
  B --> G[Aggregate dashboard]
  B --> H[Pseudonymous CSV export]
```

```mermaid
flowchart LR
  Consent --> Survey
  Survey --> GroupClassification
  GroupClassification --> AssessmentSetup
  AssessmentSetup --> ServerGeneratedQuestionSet
  ServerGeneratedQuestionSet --> Submission
  Submission --> ServerScoring
  ServerScoring --> Results
  Results --> Dashboard
```

The application uses Next.js server components and server actions, Supabase SSR authentication, and PostgreSQL RLS. Calculated scores are created only in server actions, not by the browser.
