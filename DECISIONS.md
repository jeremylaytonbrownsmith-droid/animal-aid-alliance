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
