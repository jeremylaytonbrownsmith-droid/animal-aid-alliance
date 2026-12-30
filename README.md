# Animal Aid Alliance — Spay & Neuter Clinic EMR

A veterinary clinic EMR and management system for Animal Aid Alliance's
high-volume spay/neuter clinics — built to replace paying a monthly fee
to IDEXX Neo, ezyVet, Clinic HQ, Avamark, or EZ Vet with a one-time
custom build tailored to their exact workflow.

See `CLAUDE.md` for the hard rules, build pathway, and what exists today.
See `DECISIONS.md` for what's still open or needs verification before
building further (especially the controlled-substance and rabies
certificate requirements — don't guess at those).

## Getting started

```bash
cp .env.example .env   # fill in DATABASE_URL
npm install
npx prisma migrate deploy
npm run dev
```

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | `prisma migrate deploy` + production build |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |

CI (`.github/workflows/ci.yml`) runs all of the above against a real
Postgres service container on every push.
