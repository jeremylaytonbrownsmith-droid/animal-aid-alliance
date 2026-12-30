# Open questions

Resolved by the real spec (functional requirements, Dec 2026):
- ~~Scope: narrow medical tool vs. fuller shelter-management shape?~~ —
  resolved: full veterinary clinic EMR for HQHVSN, not a shelter system.
  No fundraising/donor portal in the spec at all (the earlier
  fundraising-tie-in concept doesn't apply — glad it wasn't built first).
- ~~Existing systems~~ — resolved: nothing to migrate from; this replaces
  paying for IDEXX Neo/ezyVet/Clinic HQ/Avamark/EZ Vet going forward.
- ~~Aesthetic direction~~ — resolved: the client's real brand (dark/bright
  teal, hot pink), not the earlier Buzz-inspired guess.

Still open, blocked on verification or the client:

- **North Carolina rabies certificate requirements** (spec section 12) —
  the spec itself says "verify before implementation." Don't guess at
  certificate fields or tag-inventory rules.
- **Controlled substance recordkeeping requirements** (spec section 19) —
  the spec itself says "verify applicable controlled substance
  requirements." Anesthetic/pain medications used in surgery are likely
  DEA-regulated even in veterinary use; confirm what reconciliation and
  logging is legally required before building that module for real use.
  Built so far (`InventoryItem`/`InventoryTransaction`,
  `canManageControlledSubstances` in `src/lib/auth/permissions.ts`):
  receive/use/waste/adjust/count tracking with a running on-hand
  balance, and a required witness on controlled-substance waste. The
  witness requirement is a conservative default, not a confirmed legal
  one — don't treat it as compliant until verified.
- **Cost-per-surgery / true clinic financials** — not built, and
  shouldn't be estimated. `AnesthesiaDrugEntry.medicationName` is
  free-text (not a `Medication` foreign key) and `Prescription.quantity`
  is a free-text string like "30 tablets" — neither can be reliably
  multiplied against `Medication.costCents` to get a real drug cost per
  appointment. `calculateAppointmentBalance` (service charges vs.
  payments collected) is built and reliable; a genuine cost-per-surgery
  figure needs either a schema change (link anesthesia drug entries to
  the `Medication` catalog, capture prescription quantity as a number)
  or a decision that approximate reporting is good enough. Ask the
  client before assuming either.
- **Clinical review commitment** — confirm with Julie that Dr. Daube or
  Dr. Boggs will formally review the anesthesia/surgical/rabies workflows
  before they go live (see CLAUDE.md hard rule 6). Board membership alone
  isn't the same as a committed review.
- **Payment processor**: spec recommends Square or Stripe (section 24).
  Not chosen yet — follow the same adapter-behind-an-interface pattern as
  both Second Chance apps.
- **Integrations to evaluate** (section 24): Jotform for registration,
  AKC Reunite for microchips, DYMO/Zebra label printing, barcode
  scanners, accounting software. "Evaluate API availability, costs and
  reliability" per the spec — not yet done.
- **Data dictionary** — the spec's own next step (section 26): field
  types, required/optional status, validation, defaults, permissions,
  and record relationships, beyond what Stage 1's schema already
  captures. Needed before Stage 4 (clinical records) in particular.
- **Clinic fee** — spec says "$15 per owner animal, configurable." Confirm
  current fee and any per-location variation before building financials.

## UI/UX reference from real competitor products (ClinicHQ, IDEXX Neo)

ClinicHQ is the closer model for this build than ezyVet or IDEXX Neo —
it's built specifically for HQHVSN clinics, and its screens map almost
exactly onto the spec's own sections. Concrete patterns worth adopting:

- **Button-based rapid entry** for exam/vitals (WNL/Abnormal, NRM/
  Abnormal/Could Not Exam) instead of free-text fields — much faster for
  high-volume same-day data entry than typing.
- **Patient-flow grid with inline per-patient drug-dose columns** —
  weight-based doses shown directly in the day's patient list, not
  buried in a separate record per animal.
- **Daily summary counts** (Pending/Declined/Deaths/Successful
  Surgeries/Wellness/Rechecks/Total) — matches spec section 21's
  reporting almost verbatim, good lightweight pattern to replicate.
- **Cage card template** — a real, reusable layout (breed/age/weight/
  color/date, patient name, owner name, service list, Dr. Exam/Pre-med/
  Nutrical/Snack/Sx checkboxes) for spec section 7's print requirement.
- **Curbside/text-based check-in and e-signature consent** — signed
  ahead of time by email, or curbside on a tablet if not, with a
  multi-step "Fill Required Fields → Sign → Summary" flow.
- **⚠️ Schema gap found**: ClinicHQ lets staff predefine **service
  packages** at booking (e.g. a "Puppy Package" bundling Bordetella +
  DA2PP + Rabies + Flea Treatment at one price) alongside à la carte
  services, with the itemized total shown live. Stage 1's schema has no
  `Service`/`ServicePackage` concept yet — needed before Stage 2's
  registration/scheduling UI, since pricing and the eventual itemized
  receipt both depend on it.
- **E-payment requests and deposits** — a button sends the client a
  payment link by email from the check-in queue; booking also offers an
  optional small deposit to expedite check-in. Relevant to spec sections
  20 and 24 (Square/Stripe).
- **Age captured as Years + Months dropdowns at booking**, not a literal
  birth date — worth matching this UX in Stage 2 even though the schema
  stores `birthDateActual`/`birthDateEstimated` (back-calculate from the
  years/months the owner enters, rather than asking them for a date they
  likely don't know exactly).
- **⚠️ Legal lead, not a copy source**: a real NC clinic's consent form
  (shown in these screenshots) cites "the State of North Carolina under
  GS 90-187.7(a)" for animal retention/release terms. That's a real
  statute worth researching for the "verify NC requirements" item above
  — but the form's actual wording is someone else's clinic's copyrighted
  legal text, not something to copy into AAA's app. AAA's own consent
  forms still need the client's attorney, same as CLAUDE.md already says.
