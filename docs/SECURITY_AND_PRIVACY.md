# Security and Privacy

## Controls

- Supabase authentication protects private routes through SSR and proxy checks.
- Consent is required before the survey or assessment is available.
- The browser receives no MCQ answer key.
- Assessment scores are calculated by a server action from server-side question records.
- Research exports use pseudonymous participant codes.
- CSV values are checked to reduce spreadsheet formula injection.
- `.env.local` is excluded through `.gitignore`.
- `.env.example` contains placeholders only.

## Current roles

The existing implementation defines `student` and `admin` roles. It has not introduced a separate researcher role.

## Credential finding

An existing `.env.local` contains Supabase credentials. The service-role key must be rotated if it may have been exposed outside the authorized environment. This document intentionally does not reproduce it.
