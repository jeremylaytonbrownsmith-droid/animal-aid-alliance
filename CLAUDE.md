# Animal Aid Alliance — Spay & Neuter Clinic EMR

Real functional requirements received from the client (Julie Paddison,
Dec 2026) — a full veterinary clinic management system for high-volume
spay/neuter (HQHVSN), modeled on the general capabilities of IDEXX Neo,
ezyVet, and Clinic HQ. Built to avoid the recurring monthly licensing fees
those (and Avamark, EZ Vet) charge — a one-time build, not a subscription.

Despite the client's own word "simple," the actual spec is **not** simple:
it's comparable in scope to real commercial veterinary practice-management
software. Treat this as a multi-stage build, not a quick app.

Separate project from Second Chance Pet Adoptions' two apps
(`second-chance-nc`, `second-chance-photo-contest`). Different client,
different data, different deployment — never share code, database,
environment variables, or secrets between them.

## Hard rules

1. **No real PHI/patient data in seed, demo, or test fixtures.** Synthetic
   only, same as both Second Chance apps.
2. **All money is integer cents.** No floats, ever.
3. **Every mutation that touches a medical record, a signed form, or
   money writes an audit row** (`AuditLog`) — who, what, when, before/after.
4. **Nothing is hard deleted.** Soft delete (`voidedAt` + reason) for
   owners and patients; signed forms are immutable — a correction creates
   a new one, never edits a signed record in place.
5. **Historical encounters, surgeries, vaccines, meds, labs, and
   complications are never overwritten** — the patient record is
   permanent and additive (spec section 4).
6. **⚠️ Clinical safety gate**: the anesthesia, controlled-substance, and
   rabies-certification modules are built and tested with synthetic data
   like everything else, but do not go live on a real patient until a
   licensed veterinarian (Dr. Kiley Daube or Dr. Eve Boggs, both on AAA's
   board) has reviewed those specific workflows. This is a safety gate,
   not a timeline gate — build freely, just don't flip it on for real
   animals without that review.
7. **Verify before implementing, don't guess**: North Carolina rabies
   certificate requirements and controlled-substance recordkeeping
   requirements (spec sections 12, 19) need real verification, not
   assumption. Track in `DECISIONS.md` until confirmed.

## Build pathway (sequenced by risk, not by the spec's own phase numbers)

1. **Foundation** — schema, the 11 staff/partner roles, owner + patient
   records. *(Done — see below.)*
2. **Registration & scheduling** — e-forms/consent, appointment
   capacity/waitlist, prior-record uploads.
3. **Clinic-day operations** — check-in, real-time workflow dashboard
   (the `AppointmentStatus` lifecycle already in the schema).
4. **⚠️ Clinical records** — pre-op exam, anesthesia, surgery,
   vaccination, rabies certificate, medications/prescriptions. Gated per
   hard rule 6 above before real use.
5. **Operations** — inventory (incl. controlled substances), clinic
   financials/cost-per-surgery, reporting, integrations (Jotform, AKC
   Reunite, Square/Stripe, DYMO/Zebra, email/SMS).

## What exists today (Stage 1, foundation)

- `prisma/schema.prisma`: `AppUser` (role enum matching spec section 22),
  `ClinicLocation`, `Owner`, `Patient`, `PriorRecordUpload`, `Appointment`
  (status enum matches spec section 17's dashboard states exactly),
  `ConsentForm`, `AuditLog`.
- Pure, tested logic: `calculateAge`/`formatAge` (spec section 4 — age is
  derived from birth date, never stored) and `checkAppointmentCapacity`
  (spec section 5 — blocks overbooking unless explicitly overridden).
- A placeholder dashboard proving the DB connection and theme — real
  registration/scheduling UI is next, not built yet.

## Visual direction

Dark teal + bright teal, hot pink accent — the client's own real brand
(animal-aid-alliance.org), not a guess. See `src/app/globals.css`.

## Working conventions

Same stack as both Second Chance apps for consistency: Next.js (App
Router) + TypeScript, PostgreSQL via Prisma, Vitest. CI runs
migrate/typegen/typecheck/lint/test/build on every push (lesson learned
twice on the other two apps: `next typegen` must run before `tsc` on a
fresh checkout, or it fails on a phantom `LayoutProps` error — baked into
this repo's CI from day one instead of hitting it a third time).
