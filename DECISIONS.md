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
  researched (web research, not a full direct read of the cited statute
  text — confirm firsthand before relying on this for a real patient).
  **Correction (Dec 31)**: an earlier pass of this entry claimed a rabies
  certificate is valid for exactly **one year from the date administered,
  regardless of the vaccine manufacturer's labeled duration**, full stop.
  That's only true when a **certified rabies vaccinator** gives the shot.
  For a **licensed veterinarian**, annual revaccination is required for
  every rabies vaccine *except* the USDA-approved 3-year vaccine — so a
  vet-administered booster with a 3-year vaccine can legitimately be valid
  for 3 years. Per NC DHHS guidance, a booster is due within one year of
  the first vaccination, then every 1, 3, or 4 years depending on species
  and vaccine product. Confirmed from NCGS 130A-185, 130A-189, 130A-186,
  and 10A NCAC 41G .0101 that who administers the shot, and the 1-year-only
  rule for a certified vaccinator specifically, and these statute numbers,
  all still check out.
  Built: `RabiesCertificate.legalExpiresAt` is computed as administration
  date + 1 year, always (`legalRabiesExpiry` in
  `src/app/api/appointments/[id]/vaccination/route.ts`), deliberately
  separate from `VaccinationRecord.nextDueDate` (the vaccine's medical
  booster schedule). **This is a known gap, not an oversight**: the
  hardcoded 1-year value is safe (never overstates validity) but will
  understate a licensed vet's 3-year booster. See
  `CLINICAL_REVIEW_PACKET.md` section 3 — once the vets confirm which
  vaccine product(s) this clinic actually uses and the real interval,
  whoever builds the app next needs to decide whether to add a
  species/vaccine-dependent interval or keep the conservative 1-year
  default. Original certificate goes to the owner, vaccinator
  keeps a copy — printable at `/rabies-certificate/[id]`, linked from
  the vaccination page and patient record. A rabies tag number must
  also be issued and recorded (`RabiesCertificate.tagNumber`, now
  captured on the vaccination form) — only administered by a licensed
  vet, a supervised registered vet tech, or a certified rabies
  vaccinator, with a USDA-licensed vaccine.
  **Not confirmed**: the exact Commission-mandated certificate field
  list (the rule required by NCGS 130A-189 wasn't directly located).
  The certificate's fields follow the national NASPHV Form 51 model,
  which NC practice uses as the de facto standard — a reasonable,
  well-sourced model, not a confirmed exact legal template. Added
  `AppUser.licenseNumber` so the certificate can show the supervising
  vet's NC license number (also useful for CSRS reporting below).
- **Controlled substance recordkeeping requirements** (spec section 19) —
  researched. **Confirmed from NCGS § 90-104 and 10A NCAC 26E .0202**:
  NC's rule doesn't define its own recordkeeping format — it simply says
  that complying with **federal 21 CFR Part 1304** satisfies the state
  requirement. The specifics (what counts as adequate records, physical-
  count timing, retention period) come from that federal rule itself, not
  a separate NC-specific number. **Caveat (Dec 31)**: the ~2-year
  retention and roughly-every-2-years physical count figures below reflect
  general knowledge of Part 1304, not a fresh re-check of the current
  federal rule text this round — re-verify those two figures directly
  before relying on them. Built so far
  (`InventoryItem`/`InventoryTransaction`,
  `canManageControlledSubstances` in `src/lib/auth/permissions.ts`):
  receive/use/waste/adjust/count tracking with a running on-hand
  balance already matches this shape. **21 NCAC 66 .0207** sets a
  longer *general* veterinary record retention floor of 3 years — use
  whichever is longer where the two overlap.
  **New finding, not previously known**: **NCGS § 90-113.73(f)**
  explicitly makes a NC-licensed veterinarian a "dispenser" for NC's
  **Controlled Substances Reporting System (CSRS)** when dispensing
  Schedule II–V drugs (ketamine — commonly used in HQHVSN anesthesia
  protocols — is Schedule III).
  **Follow-up research, correcting the "not an exemption" line above**:
  CSRS is run by NC DHHS's Drug Control Unit; actual data submission
  goes through a vendor, **PMP Clearinghouse (Bamboo Health)**, in the
  **ASAP 4.2** telecommunication format — both a web-portal manual-
  entry path and a real batch-file upload path exist (NC Data
  Submission Dispenser Guide v4.0), due by close of the next business
  day after dispensing. Enrollment uses a DEA number, or the state-
  license failover confirmed above (NC license number in the ASAP
  record's PRE04 field) for a vet without a DEA/NPI. Civil penalties
  ($100/$250/$500 for 1st/2nd/3rd+ violations) only apply after DHHS
  gives notice of missing/incomplete reporting — not an automatic
  per-miss fine.
  **But**: NCGS § 90-113.73(c) exempts a dispenser from reporting when
  a controlled substance is "provided directly to the ultimate user in
  a quantity not exceeding a 48-hour supply." A single in-house
  ketamine dose given during surgery — administered directly to the
  patient, nothing sent home — looks like it should plausibly qualify,
  but "48-hour supply" isn't defined anywhere found for a one-time
  surgical dose, so this is a plausible reading, not a confirmed one.
  **Not built, and deliberately not yet** — if routine HQHVSN surgical
  dosing is exempt, an ASAP 4.2 reporting pipeline would be solving a
  problem the clinic doesn't have; if it isn't exempt, under-reporting
  has real regulatory exposure. Either way this needs a direct answer
  from NC CSRS before a single line of reporting code gets written —
  a specific, ready-to-send question for this is drafted below.
  Gabapentin reporting is a March 2025 addition to this area and
  should be re-verified close to go-live since it's actively changing.
  **Still not confirmed**: a witness-for-waste requirement specifically
  — no NC or federal source was found mandating it. The existing
  required witness on controlled-substance waste remains a conservative
  default, not a confirmed legal one.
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
  isn't the same as a committed review. **Made this easier to actually get**:
  `CLINICAL_REVIEW_PACKET.md` is a concrete, scoped ask — the four workflows
  broken out with exactly what's built and specific open questions per
  workflow (e.g. is the anesthesia dose-range table's drug list/ranges right
  for this clinic's protocol, is a witness really required for controlled-
  substance waste, does the rabies certificate's field list cover what's
  needed, is anything missing from the surgical record). Meant for Julie to
  forward as-is rather than asking Dr. Daube/Boggs to review the whole system
  unscoped. Still needs Julie to actually send it and get a reply — that part
  isn't something this team can do.
- **Payment processor**: spec recommends Square or Stripe (section 24).
  Researched both for this clinic's actual situation (in-person-only
  payment, walk-in front desk, nonprofit, no online checkout today);
  see the "Payment processor research" entry below for the sourced
  comparison and recommendation. **The account itself still needs
  Julie** — opening it requires the org's banking/EIN details and is a
  real business decision, not something this team can do. The real
  Square adapter below is built and tested but has never run against an
  actual account (even sandbox), since none exists yet.
- **Integrations evaluated** (section 24) — researched, not yet built or
  contracted; still needs the client to choose and fund an account:
  - **Jotform** — a real, well-documented REST API + webhooks
    ([jotform.com/apidocs](https://www.jotform.com/apidocs/)). Free
    tier exists; Bronze is ~$408/yr with a documented **50% nonprofit
    discount** — worth applying for.
    **Built, dormant, ready for an account**: the original plan ("push
    straight to `/api/registrations`") turned out not to fit — that
    route requires a signed-in staff session and a drawn signature, and
    Jotform's webhook is an unauthenticated POST from their servers, not
    a staff browser. Built instead as its own ingestion path: a webhook
    endpoint (`src/app/api/integrations/jotform/webhook/[token]/route.ts`,
    gated by a URL-path secret token since Jotform signs nothing — no
    HMAC, no shared secret, no IP allowlist exists on their side,
    confirmed from their own docs) lands every submission in a new
    `OnlineRegistrationSubmission` staging table, never straight into
    Owner/Patient. A staff member reviews it at `/intake-queue`,
    edits/confirms the parsed fields, and approving creates the real
    Owner + Patient — but deliberately does *not* create a signed
    consent form; the owner still signs that in person at check-in
    exactly as today. This only removes re-keying demographic fields,
    not the legal signature step, so it doesn't touch any of the
    unresolved `[UNVERIFIED]` consent-wording items. Field mapping
    (`src/lib/integrations/jotform/map-submission.ts` +
    `field-map.ts`) is pure and fully unit-tested, but ships with *no*
    default mapping — Jotform identifies fields by auto-assigned
    `q<N>_...` keys tied to a form's build order, which can't be known
    until a real form exists, so a wrong guess would fail silently.
    `JOTFORM_FIELD_MAP` (env var) configures it once a real form is
    built; every raw key shows as "unmapped" to the reviewing staff
    member until then, not silently dropped. Verified end-to-end
    locally (simulated webhook → staging row → review page → approve →
    real Owner/Patient + audit log → duplicate redelivery correctly
    deduped), with all test data cleaned up after. Still needed before
    this goes live: the actual Jotform account/form, `JOTFORM_WEBHOOK_TOKEN`
    and `JOTFORM_FIELD_MAP` set, and the webhook URL pasted into that
    form's integration settings — all Julie's to do once an account
    exists.
  - **AKC Reunite** — a REST enrollment API exists in a PDF spec dated
    2021 ([AKC Reunite enrollment API
    doc](https://www.akcreunite.org/wp-content/uploads/AKCReunitePetRecoveryServiceEnrollmentRESTAPIDocumentation.pdf)),
    but there's no public self-serve signup; the normal path is through
    commercial practice-management software they integrate with
    directly, with a per-clinic account manager
    (microchip@akcreunite.org / 800-252-7894). No annual fee for
    clinics. Same story for 24PetWatch/PetLink/HomeAgain — none publish
    an open developer API; PetLink requires a manually-reviewed
    "Animal Professional Account." **Needs a direct conversation with
    AKC Reunite's integration team before building anything** — don't
    build against the 2021 PDF without confirming it's current. Unlike
    Jotform, there's no safe "build it dormant" step here: without a
    real account or confirmed-current docs, code written against the
    2021 PDF could easily be wrong in a way nobody would notice until
    it's wired to a real microchip registration. The one concrete next
    step is a phone call or email to AKC Reunite's integration team
    (microchip@akcreunite.org / 800-252-7894) asking: (1) is the 2021
    REST enrollment API doc still current, (2) what does onboarding as
    a clinic actually require (account manager conversation, a
    contract, practice-management-software certification?), and (3)
    once that's answered, whether building against it is worthwhile
    given how few HQHVSN patients likely need registry enrollment vs.
    just a microchip implant logged in our own system. That call is
    Julie's to make, not this team's — until then, staff keep
    registering chips on AKC Reunite's own portal (today's actual
    workflow), which is already fine.
  - **DYMO/Zebra label printing** — neither vendor supports printing
    from a browser with zero install; both require a small desktop
    helper app per workstation (DYMO Connect; Zebra Browser Print) that
    the web app talks to locally. A known Zebra gotcha: an HTTP→HTTPS
    migration can break Browser Print's local connection. Real but
    bounded effort (a few days, not a weekend). **Skip for now** — the
    cage card and Rx label already work as printed paper pages; a real
    sticker-label workflow is a marginal UX gain for a real new
    dependency per workstation.
  - **Barcode scanners** — confirmed still true: the overwhelming
    majority are USB/Bluetooth keyboard-wedge devices needing zero
    special software — a scan just types into whatever input has
    focus. Cheap to add whenever a feature actually calls for it;
    nothing in the app asks for it yet.
  - **Accounting software** — not yet researched (no specific package
    named in the spec to start from); revisit once a payment processor
    is chosen, since that choice affects what needs to reconcile with it.
- **Data dictionary** — the spec's own next step (section 26): field
  types, required/optional status, validation, defaults, permissions,
  and record relationships, beyond what Stage 1's schema already
  captures. Needed before Stage 4 (clinical records) in particular.
- **Clinic fee** — spec says "$15 per owner animal, configurable." Confirm
  current fee and any per-location variation before building financials.
- **Clinic phone number** — `ClinicLocation.phone` is seeded with a
  literal `[UNVERIFIED — set real clinic phone]` placeholder. It now
  prints on the take-home medication label (`/rx-label/[id]`), which an
  owner actually takes home — unlike most `[UNVERIFIED]` items, this one
  is client-facing. Must be set to the real number before the label is
  ever used on a real prescription.
- **E-forms/consent coverage is partial** (spec section 2) — a model
  audit found `ConsentForm` had a schema but zero signing UI anywhere.
  Three of eight `ConsentFormType` values are wired now, at the points
  with the most real legal/safety weight: `OWNER_REGISTRATION`
  (registration page), `SURGICAL_ANESTHESIA_CONSENT` (check-in, next to
  the existing "Consent forms completed" checkbox), and
  `DISCHARGE_ACKNOWLEDGMENT` (discharge, replacing the plain
  `acknowledgedByName` text field with a real signature tied to the
  same name). All three create a real `ConsentForm` row via the shared
  `SignaturePad` component. The remaining five — `MEDICAL_HISTORY`,
  `VACCINATION_MICROCHIP_AUTHORIZATION`,
  `EMERGENCY_TREATMENT_AUTHORIZATION`, `FINANCIAL_AGREEMENT`,
  `FINANCIAL_ASSISTANCE_ELIGIBILITY` — aren't wired to any UI yet. The
  on-screen consent wording everywhere is `[UNVERIFIED]` placeholder
  text, not reviewed by counsel — same caution as the tax logic rule.
- **`PriorRecordUpload` is now wired up** (spec section 4), on
  `/patients/[id]`. A patient's prior veterinary records (e.g. an
  existing rabies certificate from another clinic) can be uploaded as
  PDF/JPEG/PNG/WebP up to 15 MB, viewed inline, and removed (soft
  delete, per hard rule 4). No cloud storage account (S3 or similar)
  has been chosen, so `src/lib/storage/adapter.ts` writes to local
  disk behind a `FileStorage` interface, the same adapter-behind-an-
  interface pattern as payments. **This only works for a
  single-server deployment** — if the app is ever deployed across
  multiple instances or serverless, swap in an S3-backed (or similar)
  implementation behind the same interface before relying on uploads,
  since a file written to one instance's disk wouldn't be visible to
  the others. Files are served only through an authenticated route
  (`/api/prior-records/[id]/file`), never from a public/static path.
- **Consent document storage is a placeholder, not a real pipeline** —
  `ConsentForm.documentUrl` currently stores the signature itself as a
  base64 PNG data URL directly in Postgres, since there's no file
  storage adapter yet. A real implementation renders the full consent
  text + signature into a PDF in real storage. Fine for a few KB
  signature image; not a path to put a multi-page scanned document on.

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

## UI/UX reference: the daily operations report (`/reports`)

At the user's request, looked at a real, already-shipped admin
dashboard (the GetMatchReady/NCYSA Learn education platform, a
different client's project — only the *pattern*, never its code,
brand, or data crossed over, same as CLAUDE.md's "never share code...
between them" applies to any other project, not just the two Second
Chance apps) for what a genuinely professional operations dashboard
looks like, since it's been refined against real user feedback over
many iterations (documented in that repo's own CLAUDE.md, including
two dashboard bugs its own client caught and had fixed). Adopted,
adapted to AAA's existing Tailwind conventions and teal/pink brand
rather than copied wholesale:
- KPI tiles with a colored left accent, a big number, a short caption,
  and a hover lift — not a plain stat list.
- Tiles are click-to-filter buttons over the records table below them,
  not static summaries — clicking "Deaths" or "Declined" shows exactly
  those appointments.
- Keep the tile count a multiple of the responsive grid's column
  counts (AAA's report uses 4 columns → 2 → 1, 8 tiles) so the layout
  never wraps into an orphaned row.
- A real "Export CSV" button on the table, not left as a future
  to-do — the first implementation of hard rule 5 ("every table is
  exportable to CSV") in this app; the rest of the admin UI's tables
  (owners, patients, payments, inventory) still need this applied.
Left out on purpose: the source dashboard's 14-day trend sparklines
and week-over-week badges. Those suit a slow-moving metric like course
enrollment; AAA's report is a same-day operational summary (spec
section 21), so a trend view would be answering a question nobody
asked yet. Worth adding later as a separate "weekly trends" view if
the client wants one — don't bolt it onto this page.

Report category definitions (`src/lib/reporting/daily-summary.ts`)
are this team's own interpretation of spec section 21's category
names (Pending/Declined/Deaths/Successful Surgeries/Wellness/
Rechecks/Total) — the written spec names the categories but not their
exact boundary rules. Confirm with the client if the counts don't
match what they expect in practice.

## Sidebar nav + dashboard redesign

Replaced the top `AppNav` bar with a persistent left `AppSidebar`
(teal, icon + label per section, active-section accent bar) and
rebuilt the dashboard (`src/app/page.tsx`) around real operational
stats instead of static owner/patient totals: today's appointments,
checked-in count, in-procedure count, and low-stock alerts, plus a
live board of today's appointments and a "needs attention" panel.
Approved by the client from a throwaway visual mockup before any
real code changed, per their own request to see "option 2" (the
bigger redesign) made concrete rather than described in prose.

The three "needs attention" signals are all real, already-tracked
app state, not placeholders:
- Low stock: `InventoryItem.quantityOnHand <= reorderThresholdQty`
  (same predicate already used on `/inventory`).
- A `WASTED` transaction on a controlled-substance item with no
  `witnessedByStaffId` — a real compliance gap, not cosmetic.
- Any appointment in `MEDICAL_HOLD` status.
Each line only renders when its count is nonzero — an empty "Needs
attention" card says so, it never shows placeholder copy.

`public/brand/logo-mark.png` is a second, sidebar-specific export of
the client's logo: same circle/paw/lettering artwork, recolored
(white disc, teal line art, transparent outside the circle) so it
reads clearly against the sidebar's dark teal background. The
original `public/brand/logo.png` (teal disc, light lettering) is
unchanged and still used everywhere the background is white (login,
the mobile top bar, favicons) — recoloring that one too was out of
scope for what was asked here.

Small hand-rolled icon set (`src/components/icons.tsx`, stroke-only
SVGs) backs both the sidebar nav and the new stat tiles — not worth
adding an icon library dependency for a dozen simple shapes, and it
matches how `AppNav`'s old hamburger icon was already done.

## Anesthesia dose-range reference check

Added a live reference-range check on the anesthesia drug entry form
(`src/lib/anesthesia/drug-reference.ts`, wired in via the client
component `src/components/DoseRangeFields.tsx`): typing a known drug
name and a mg/kg dose now shows the standard range inline and flags
when the entered dose falls outside it. This doesn't replace the
existing calculated-dose math (`src/lib/anesthesia/dosing.ts`) — it's
a second, independent check against a known drug, same relationship
as a pharmacy's "this looks unusual" flag: a vet can still enter
whatever dose they intend, nothing is blocked.

**The mg/kg ranges in `drug-reference.ts` are `[UNVERIFIED]`** —
standard published veterinary pharmacology ranges, not this clinic's
own confirmed protocol, and the list of drugs covered is not
necessarily this clinic's actual formulary. This sits squarely under
CLAUDE.md hard rule 6 (the clinical safety gate already covering the
whole anesthesia module, surfaced by `ClinicalGateBanner` on this
page): build and test freely with synthetic data, but Dr. Daube or
Dr. Boggs needs to confirm the actual ranges and drug list this
clinic wants before this goes live on a real patient. An unrecognized
drug name shows no range at all rather than a guessed one.

## Scheduling was missing a time-of-day field

`BookingForm` only had a date picker — `Appointment.scheduledDate` is a
full timestamp (used elsewhere to show "9:00 AM" on the live board and
dashboard), but there was no way to actually choose a time, only a day.
Added a `<input type="time" step={900}>` next to the date field and
combined the two into one ISO string before posting; the API already
accepted any parseable date string, so no backend change was needed.
No clinic open-hours constraint is enforced on the time field — that
needs the client's real hours, which aren't on file yet.

## Fixed cross-project contamination from working on both AAA and Second Chance in parallel

A user-facing audit turned up copy-paste leftovers from the other,
unrelated client's apps (`second-chance-nc`/`second-chance-photo-contest`)
that had slipped into this codebase — exactly what CLAUDE.md's "never
share code... between them" line exists to prevent:
- `src/app/register/page.tsx` literally said "**Second Chance** may
  offer reduced-fee or waived services" in the financial-assistance
  section a real owner reads and fills out — fixed to say Animal Aid
  Alliance.
- Three adapter files (`notifications`, `payments`, `storage`) and one
  `DECISIONS.md` line referenced "both Second Chance apps' eTapestry
  adapter" as a design precedent. This app has no eTapestry
  integration at all (that's Second Chance's CRM, not ours) — reworded
  all four to reference this app's own other adapters instead.

Audited the rest of the repo for the same pattern (`grep -rn "Second
Chance\|eTapestry\|second-chance"`); nothing else turned up outside
CLAUDE.md's own legitimate, intentional boundary statements.

## Board report (`/reports/board`)

A separate rollup from the daily operations report, for board
governance rather than day-to-day ops — the "weekly/monthly trends"
view flagged as deliberately out of scope for the daily dashboard
earlier in this file.

- Headline tiles for a selected period (this month / last month / this
  quarter / year to date): revenue collected, total appointments, and
  the same category breakdown as the daily report (successful
  surgeries, wellness, rechecks, declined, deaths, cancelled/no-show) —
  reuses `calculateDailySummary` unchanged over a wider date range
  rather than inventing a second set of category rules that could
  drift from the daily report's.
- A trailing 6-month trend table (always the last 6 months from today,
  independent of the period picker above it) so a board sees momentum,
  not just a snapshot.
- A governance/risk section with the two real, already-tracked signals
  that matter for oversight: unwitnessed controlled-substance waste
  (scoped to the selected period) and patients currently on medical
  hold (a point-in-time count — holds aren't period-scoped events).
  Deliberately didn't invent an "audit gap" metric or similar that
  isn't backed by a real, already-tracked signal.
- Revenue is `Payment.amountCents` summed where `voidedAt` is null,
  grouped by `collectedAt`'s month — nothing new, same fields the
  Payments page already uses.
- CSV export (hard rule 5) exports the trend table, since that's the
  more useful board-packet artifact than a raw appointment list.

## Payment processor research (sourced, not a final decision)

Researched Square vs Stripe specifically for how this clinic actually
takes payment: an in-person, walk-in front desk, no online checkout or
remote invoicing today. Current as of this research — rates/programs
change; re-verify before actually opening an account.

- **Rates**: Square in-person is 2.6% + 15¢ (free plan) or 2.4% + 15¢
  on a $149/mo plan; Stripe in-person is a flat 2.7% + 5¢ with no
  monthly fee either way. In practice these are nearly identical at
  this clinic's typical transaction size (~$100) and Stripe is
  marginally cheaper on smaller line items (its 5¢ fixed fee vs
  Square's 15¢). Neither requires a monthly fee to accept payments at
  all.
- **Hardware**: both offer a ~$59 basic card reader and a ~$299
  smart-terminal option; comparable.
- **Nonprofit discount — don't assume either applies**: Square has
  none. Stripe does have a nonprofit fee-discount program, but it only
  applies when 80%+ of payment volume is tax-deductible donations —
  this clinic's payments are spay/neuter service fees, not donations,
  so **the Stripe nonprofit discount almost certainly would not apply**
  to day-to-day billing here. Don't factor it into the decision.
- **Integration fit — the deciding factor**: Square's Terminal API is
  plain REST (create a checkout, poll or get a webhook on completion)
  with no required client-side SDK, explicitly supporting a plain web
  app with no native POS app. Stripe Terminal is comparably capable but
  expects a thicker client-side JS SDK handling the reader-pairing
  handshake. This app is already deliberately light on client-side JS
  (most pages are server-rendered forms; `"use client"` components are
  the exception, not the rule) — Square's pure-REST model is the
  better architectural fit here, not just a marginally cheaper one.

**Recommendation: Square**, primarily for integration fit (REST-only,
no new client-side payment SDK to adopt) given this app's existing
architecture, with cost being a near-wash either way. This is a
recommendation, not a decision — Julie can override it, and either way
opening the actual merchant account is hers to do.

**Built in anticipation of that account**:
`src/lib/payments/square-adapter.ts` is a real (not fake)
`PaymentProcessor` implementation against Square's documented Terminal
API — creates a checkout for the exact integer-cent amount, then polls
for completion (COMPLETED/CANCELED) rather than requiring a webhook
endpoint, since standing up a public webhook before the clinic is even
deployed isn't practical, and a single-location clinic doesn't need
one yet. Implemented with plain `fetch` rather than Square's Node SDK —
their Terminal API is a handful of JSON calls, not worth a new
dependency for, same reasoning as this app's hand-rolled icon set.
Exhaustively unit-tested with a mocked fetch (checkout creation,
polling through intermediate statuses, decline, timeout, malformed
responses) but **never run against a real Square account, sandbox
included** — needs that smoke test before it ever replaces
`FakePaymentProcessor` at either call site
(`src/app/api/appointments/route.ts`,
`src/app/api/appointments/[id]/payments/route.ts`), which are
unchanged and still use the fake adapter today. Swapping it in once a
sandbox account exists is a one-line change at each call site plus
setting `SQUARE_ACCESS_TOKEN`/`SQUARE_LOCATION_ID`/`SQUARE_DEVICE_ID`.

## NC CSRS reporting — the one open question blocking it

See the "Controlled substance recordkeeping requirements" entry above
for the full research. The single thing blocking a decision either way
(build an ASAP 4.2 reporting pipeline, or build nothing because it's
exempt) is whether NCGS § 90-113.73(c)'s 48-hour-supply direct-to-
patient exemption covers a routine in-house surgical dose. NC DHHS has
already fielded animal-specific CSRS questions before (a published
gabapentin/shelter FAQ exists), so asking them directly is realistic.
Draft question, ready to send to NC CSRS (nccsrs@dhhs.nc.gov):

> We run [clinic name], a high-quality/high-volume spay-neuter clinic
> in North Carolina. Our veterinarians administer Schedule II–V
> controlled substances (primarily ketamine) directly to animal
> patients during surgery, as a single in-house dose — nothing is
> dispensed to the owner to take home. Does this fall under the
> 48-hour-supply direct-to-patient exemption in NCGS § 90-113.73(c),
> or does it require CSRS/ASAP 4.2 reporting? If it is reportable, is
> there any veterinary-specific guidance on how to complete the ASAP
> 4.2 record given the "patient" is an animal rather than a human
> (e.g. the Patient ID/DOB/Gender fields)?

Sending this is Julie's to do, not this team's — it needs to come from
the clinic as the actual (prospective) CSRS dispenser. Once there's an
answer: if exempt, nothing to build; if not, the submission mechanism
is confirmed real and buildable (ASAP 4.2 batch file to PMP
Clearinghouse) and can follow the same adapter-behind-an-interface,
build-a-real-implementation-before-an-account-exists pattern already
used for the Square payment adapter.

## Hosted demo (Vercel)

- **All data on the hosted demo is fictional.** `scripts/seed-demo.ts` adds it
  only when `SEED_DEMO_DATA=true`, which `vercel.json` sets. Before any real
  use: remove that flag and start from a new, empty database.
- **The demo's clinic day follows the calendar.** Signing in moves the
  `demo-today-*` and `demo-upcoming-*` visits to the current date
  (`src/lib/demo/roll-demo-day.ts`); it does nothing without those rows.
- **The server runs on North Carolina time** (`src/instrumentation.ts`).
  Hosted servers default to UTC, which made "today" roll over at 7 or 8 PM.
- **Prior-record uploads don't work on Vercel**: they're written to local
  disk, which is read-only there. Needs a hosted storage adapter.
- **"Deaths" reads "Passed away" on screen** in both reports, in a muted
  color. The count is unchanged, and the spreadsheet export and surgical
  record keep the plain clinical wording.
