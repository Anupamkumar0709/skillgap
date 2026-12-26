# Skill Gap Analyzer

Skill Gap Analyzer is a Next.js and Supabase research platform for the P102 study:

**Impact of Digital Learning Platforms on Student Employability Skills**

The application supports informed consent, a structured digital-learning survey, standardized competency assessment, participant grouping, student results, administrator analytics, and pseudonymous CSV export.

## Development

```powershell
npm ci
npm run dev
```

## Verification

```powershell
npm test
npm run validate:question-bank
npm run lint
npx tsc --noEmit
npm run build
```

Copy `.env.example` to `.env.local` and provide a Supabase project URL and keys.

## Assessment question banks

The formal P102 questions and both answer keys are kept in local, git-ignored JSON files. Validate them with `npm run validate:question-bank`; after applying the additive migrations to an isolated Supabase project, seed them with:

```powershell
node scripts/seed-mcq-questions.mjs
```

The seed command requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. The revised formal instrument remains a draft until an administrator records completed academic approval and expert review. Do not commit either private question-bank JSON file or run the seed command against production without separate approval.

## Documentation

- [Project audit](docs/PROJECT_AUDIT.md)
- [Implementation progress](docs/IMPLEMENTATION_PROGRESS.md)
- [Research methodology](docs/RESEARCH_METHODOLOGY.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [Data dictionary](docs/DATA_DICTIONARY.md)
- [Statistical methods](docs/STATISTICAL_METHODS.md)
- [Security and privacy](docs/SECURITY_AND_PRIVACY.md)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md)
- [Testing report](docs/TESTING_REPORT.md)
- [Requirement traceability](docs/REQUIREMENT_TRACEABILITY.md)

Assessment outputs are assessment indicators, not validated workplace or hiring evaluations. Comparative findings are associational and must not be presented as causal evidence.
