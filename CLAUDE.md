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
   assumption. Now researched with statute/rule citations in
   `DECISIONS.md` — the big-ticket facts (1-year certificate validity
   as a conservative default — a licensed vet's 3-year booster can be
   valid longer; NC controlled-substance recordkeeping
   defers wholly to federal 21 CFR Part 1304; a real CSRS reporting
   duty exists) are sourced and built against. The exact certificate
   field list and the witness-for-waste requirement are still not
   confirmed from a primary source — don't treat either as settled
   without a direct statute/rule read or legal sign-off before this
   goes live on a real patient.

## Build pathway (sequenced by risk, not by the spec's own phase numbers)

1. **Foundation** — schema, the 11 staff/partner roles, owner + patient
   records. *(Done.)*
2. **Registration & scheduling** — e-forms/consent, appointment
   capacity/waitlist, prior-record uploads. *(Done.)*
3. **Clinic-day operations** — check-in, real-time workflow dashboard
   (the `AppointmentStatus` lifecycle already in the schema). *(Done.)*
4. **⚠️ Clinical records** — pre-op exam, anesthesia, surgery,
   vaccination, rabies certificate, medications/prescriptions. Gated per
   hard rule 6 above before real use. *(Done — permission layer in
   `src/lib/auth/permissions.ts`.)*
5. **Operations** — inventory (incl. controlled substances), clinic
   financials/cost-per-surgery, reporting, integrations (Jotform, AKC
   Reunite, Square/Stripe, DYMO/Zebra, email/SMS). *(As far as it can go
   without the client — payments, inventory/controlled-substance
   tracking, the daily operations report, an owner/patient directory
   with a full lifetime record view, CSV export across every admin
   table, a printable cage card, and a notification adapter (console-
   logging until a vendor is chosen) are all done. What's left needs
   the client, not more engineering: see "What's left, and why" below.)*

## What exists today (through Stage 5, in progress)

- Full schema in `prisma/schema.prisma`: foundation (`AppUser`,
  `ClinicLocation`, `Owner`, `Patient`, `PriorRecordUpload`), scheduling
  (`Appointment`, `Service`, `ServicePackage`, `ConsentForm`), the
  Stage 4 clinical records (`PreOpExam`, `AnesthesiaRecord` +
  drug/monitoring entries, `SurgicalRecord`, `VaccinationRecord`,
  `RabiesCertificate`, `MicrochipRecord`, `Medication`, `Prescription`,
  `RecoveryRecord`, `DischargeRecord`), and Stage 5's `Payment`,
  `InventoryItem`, `InventoryTransaction`, plus `AuditLog` throughout.
- Role permissions enforced in code (`src/lib/auth/permissions.ts`):
  clinical signing, clinical care, recovery/discharge staffing, and
  finance/controlled-substance management each have their own function
  with exhaustive tests — see spec section 22.
- Full UI: registration → scheduling → check-in → the real-time
  workflow board → every Stage 4 clinical page (gated per hard rule 6)
  → billing (`/billing/[id]`) → inventory (`/inventory`), including
  controlled-substance waste logging with a required witness
  [UNVERIFIED — see DECISIONS.md] → a daily operations report
  (`/reports`, spec section 21) with click-to-filter KPI tiles and a
  CSV export — the pattern is adapted from a real, battle-tested admin
  dashboard at the user's request; see DECISIONS.md.
- Pure, tested logic: `calculateAge`/`formatAge`, `checkAppointmentCapacity`,
  `calculateDose`, `canTransition`/`getAllowedNextStatuses`,
  `calculateAppointmentBalance`, `parseDollarsToCents`.
- **Known gap**: true cost-per-surgery isn't built. `AnesthesiaDrugEntry`
  stores its drug by free-text name (not a `Medication` foreign key), and
  `Prescription.quantity` is a free-text string (e.g. "30 tablets"), not
  a number — so drug cost can't be reliably attributed per appointment
  without a schema change. `calculateAppointmentBalance` covers charges
  vs. payments (reliable), not drug/supply cost. Flagged, not guessed
  at — see DECISIONS.md.
- Installable as a PWA (manifest + icons + Apple meta tags) on iPhone,
  iPad, and desktop — deliberately no offline support; this app always
  needs a live connection, never a stale local cache of clinical or
  financial data.
- Payment processor and most of spec section 24's integrations
  (Jotform, AKC Reunite, DYMO/Zebra, accounting software) aren't chosen
  or built yet — `src/lib/payments/adapter.ts` is the interface a real
  processor will implement, with a fake implementation for now.
- An owner/patient directory (`/owners`, `/owners/[id]`) and a unified
  lifetime patient record (`/patients/[id]`) — spec section 4's "the
  patient record is permanent and additive" had no browsable view
  before this; now every appointment, vaccination, prescription, and
  complication for a patient is in one place, linked from the
  dashboard, the board, and the owner directory.
- CSV export (hard rule 5) now covers every admin table: owners,
  patients, payments, inventory items, and a single item's full
  transaction history — not just the reports page.
- A printable cage card (`/cage-card/[id]`, spec section 7) — breed/
  age/weight/color, owner, service list, and a hand-checked staff
  checklist, linked from the board.
- A notification adapter (`src/lib/notifications/adapter.ts`) for
  booking confirmations — logs to the server console until a real
  email/SMS vendor is chosen, same pattern as payments. Only fires when
  the owner has actually consented to contact.
- A printable take-home medication label (`/rx-label/[id]`, spec
  section 14) and a printable rabies vaccination certificate
  (`/rabies-certificate/[id]`, spec section 13) — the certificate's
  "valid until" is administration + 1 year per NC law, computed
  separately from the vaccine's own medical booster schedule. See
  DECISIONS.md for what's sourced vs. still unconfirmed.
- Touch/mouse signature capture (`src/components/SignaturePad.tsx`,
  Pointer Events — works on iPad, phone, and desktop) wired into real
  `ConsentForm` records, not just checkboxes. All eight
  `ConsentFormType` values are now signed somewhere, reusing one
  signature per visit rather than asking the owner to draw it
  repeatedly: registration captures `OWNER_REGISTRATION`,
  `MEDICAL_HISTORY`, and (if requested) `FINANCIAL_ASSISTANCE_ELIGIBILITY`
  from one signature; check-in's intake packet captures
  `SURGICAL_ANESTHESIA_CONSENT`, `VACCINATION_MICROCHIP_AUTHORIZATION`,
  `EMERGENCY_TREATMENT_AUTHORIZATION`, and `FINANCIAL_AGREEMENT` from
  one signature; discharge captures `DISCHARGE_ACKNOWLEDGMENT`. All
  the on-screen consent text is placeholder, `[UNVERIFIED]` legal
  language pending real wording from the client — same caution as the
  tax logic rule at the top of this file.
- Prior-record file uploads (`/patients/[id]`, spec section 4) behind a
  local-disk `FileStorage` adapter (`src/lib/storage/adapter.ts`) —
  same adapter pattern as payments, swap in real cloud storage before
  a multi-instance deployment. See DECISIONS.md.
- A scannable Code128 barcode on the cage card
  (`src/components/Barcode.tsx`, via `jsbarcode`), encoding the
  appointment ID — any standard USB/Bluetooth scanner reads it as
  keyboard input with no special software.

## What's left, and why

Everything below is blocked on the client, not on more engineering —
they need a decision, an account, or a sign-off this team can't make
for them:

- **Clinical review** (hard rule 6): Dr. Daube or Dr. Boggs reviewing
  the anesthesia/surgical/rabies workflows before any real patient
  touches them. Nothing here goes live without it.
- **Legal verification** (hard rule 7): now sourced with statute/rule
  citations (DECISIONS.md), not blind guesses — but a web search isn't
  a lawyer. NC's CSRS controlled-substance reporting duty is a newly
  found *real* requirement with no reporting mechanism built yet
  (needs a client decision, like the payment processor); the rabies
  certificate's exact required field list and a witness-for-waste
  requirement remain genuinely unconfirmed from any primary source.
- **Payment processor**: Square or Stripe (spec section 24), not
  chosen. `src/lib/payments/adapter.ts` is ready for whichever it is.
- **Integrations needing a vendor account or contract**: all four
  researched now (DECISIONS.md has the detail). Jotform has a real API
  and a nonprofit discount — worth building once there's an account.
  AKC Reunite's API needs a direct conversation with their integration
  team (no public signup, and the only spec found is from 2021) — keep
  registering chips on their portal manually until that happens.
  DYMO/Zebra label printing needs a desktop helper app per workstation
  for marginal gain over the paper cage card/Rx label already built —
  recommend skipping. Accounting software not yet researched; revisit
  once a payment processor is chosen.
- **Clinic fee and a few free-text fields**: the $15/animal fee,
  `preferredCommunication`'s exact value set, `ownershipStatus`'s exact
  set — all noted `[UNVERIFIED]` pending Julie's confirmation.
- **Cost-per-surgery**: not an external blocker, but a real data gap —
  anesthesia drug entries and prescription quantities aren't
  structured enough to compute a reliable per-surgery cost yet (see
  DECISIONS.md). Needs a product decision (is an estimate good enough,
  or is the schema change worth it) before building it either way.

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
