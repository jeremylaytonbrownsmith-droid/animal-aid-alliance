# Animal Aid Alliance — EMR + Fundraising App

**Status: pre-spec / concept stage.** The client (Animal Aid Alliance, via
Julie) asked about "a simple electronic medical record app" but hasn't sent
real specs yet. Nothing below is confirmed scope — it's a starting shape
based on research into comparable products (Buzz Rescue Group, shelter
recordkeeping standards) so real specs can be evaluated quickly when they
arrive, not a committed design. Treat every section here as a draft to be
revised against the real specs, not a spec to build strictly to.

Separate project from Second Chance Pet Adoptions' two apps
(`second-chance-nc`, `second-chance-photo-contest`). Different client,
different data, different deployment — never share code, database,
environment variables, or secrets between them.

## The core idea: one backend, two portals

- **Staff portal**: full animal record — intake, medical history
  (vaccinations, treatments, meds, spay/neuter, vet visits), outcome.
  This is the closest thing to the "EMR" Julie asked about.
- **Donor/public portal**: same underlying data, but only ever exposes
  safe aggregates and story-level content (animals helped, funds raised,
  adoption stories, photos) — never raw medical records. Fundraising/
  donation data ties to animal records on the backend so those aggregates
  are real numbers, not hand-maintained totals.

This mirrors how Second Chance's two apps already split admin vs. public
views of the same underlying data, and how Buzz Rescue Group (a real,
comparable product) structures Animal Management + Medical + Fundraising
as one platform with different views per audience.

## Hard rules (apply once real building starts)

1. **No real PHI/animal-medical data in seed, demo, or test fixtures.**
   Synthetic only, same as the auction/photo-contest apps' demo data.
2. **All money is integer cents.** No floats, ever.
3. **Every mutation that touches money or a medical record writes an
   audit row** — who, what, when, before/after.
4. **Nothing is hard deleted.** Soft delete with a reason, same pattern
   as both Second Chance apps.
5. **Donor-facing views never expose raw medical records** — only
   aggregates and content explicitly meant to be public.
6. **No official/legal copy** (privacy notices, terms, anything about
   how donor funds are used) ships without the client's sign-off.

## Open questions

See `DECISIONS.md` — nothing here should be built against until Julie's
specs answer these.

## Working conventions (tentative, pending specs)

Likely the same stack as the other two apps (Next.js + TypeScript,
PostgreSQL via Prisma, Vitest) for consistency with what's already proven
to work in this engagement — confirm once specs land in case her
requirements point somewhere else (e.g., if Animal Aid Alliance already
has an EMR/CRM this needs to integrate with).
