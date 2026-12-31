# Clinical review request — for Dr. Daube or Dr. Boggs

**Why this exists:** the EMR has a built-in safety rule (see `CLAUDE.md`, hard
rule 6) that the anesthesia, controlled-substance, rabies-certification, and
surgical-record workflows cannot go live for a real patient until a licensed
veterinarian has reviewed those specific workflows and the clinical content in
them. Being on the AAA board doesn't satisfy this on its own — it has to be an
actual, documented review of the workflows below. Everything in this system is
already built and tested with synthetic data; nothing here is being used on a
real patient yet, and nothing will be until this review is done.

This doesn't need to be a meeting. A short written reply to each section below
— even "approved as-is" or "approved with these changes: ..." — is enough. If
a screen-share walkthrough is easier than reading this, happy to do that
instead.

## 1. Anesthesia drug dosing

**What's built:** each drug given is logged with a prescribed dose, a
calculated dose/volume (from `src/lib/anesthesia/dosing.ts`), an actual
dose/volume given (which can differ from the calculation — e.g. rounded to
what the syringe can measure), and a `verifiedByStaffId` — someone other than
the administering staff member confirms the calculated dose before it's
given.

**New this round:** a live reference check next to the dose field. As staff
type a drug name and dose, it flags doses outside a reference mg/kg range for
that drug. Current table (`src/lib/anesthesia/drug-reference.ts`):

| Drug | Range (mg/kg) |
|---|---|
| Ketamine | 5 – 10 |
| Dexmedetomidine | 0.005 – 0.02 |
| Butorphanol | 0.2 – 0.4 |
| Hydromorphone | 0.05 – 0.1 |
| Buprenorphine | 0.01 – 0.03 |
| Acepromazine | 0.01 – 0.05 |
| Midazolam | 0.1 – 0.3 |
| Propofol | 2 – 6 |

These are standard published veterinary anesthesia pharmacology ranges, not
this clinic's own confirmed protocol — that's exactly what needs a vet's eyes
before it's trusted on a real patient.

**Questions:**
- Are these the right drugs for this clinic's actual HQHVSN anesthesia
  protocol? Anything missing (e.g. an induction/inhalant agent like
  isoflurane or alfaxalone) or anything listed that shouldn't be?
- Are the ranges themselves correct for how this clinic actually doses — and
  should any be split by species (canine vs. feline) rather than one range
  covering both?
- Right now this is advisory only — it shows a warning but never blocks
  submission. Should it ever block, or should it stay advisory?

## 2. Controlled substances

**What's built:** a running on-hand inventory (receive / use / waste /
adjust), matching the federal recordkeeping shape in 21 CFR Part 1304
(perpetual inventory, biennial physical count, 2+ year retention — confirmed
from NCGS § 90-104 and 10A NCAC 26E .0202).

**Questions:**
- The system currently requires a witness on every controlled-substance waste
  entry. This was a conservative default on our part — no NC or federal
  source was found that explicitly mandates a witness for waste. Is that the
  right requirement for this clinic, and who's allowed to serve as that
  witness (any staff member, or does it need to be another licensed vet or
  vet tech)?
- Separately, flagging for awareness rather than asking you to solve it now:
  NCGS § 90-113.73(f) makes a NC-licensed vet a "dispenser" under NC's
  Controlled Substances Reporting System (CSRS) for Schedule II–V drugs
  (ketamine is Schedule III) — this clinic has a real CSRS reporting duty.
  The reporting mechanism itself (portal, batch file, API) isn't built yet
  and needs a decision from Julie, not a clinical sign-off — just want this
  on your radar since it involves what gets dispensed.

## 3. Rabies certification

**What's built:** `RabiesCertificate.legalExpiresAt` is computed as exactly
one year from the administration date, regardless of the vaccine's labeled
duration (confirmed from NCGS 130A-185/186/189 and 10A NCAC 41G .0101 — a
3-year-labeled vaccine still only yields a 1-year-valid NC certificate). The
certificate also captures a rabies tag number and the administering/
supervising vet's NC license number.

**Questions:**
- The certificate's field list follows the national NASPHV Form 51 model
  (the de facto NC standard) — we could not directly locate the exact
  Commission-mandated field list in the statute itself. Does the certificate
  as built (visible at `/rabies-certificate/[id]`) capture everything this
  clinic needs/is required to include?
- The system allows a licensed vet, a supervised registered vet tech, or a
  certified rabies vaccinator to administer. Does that match this clinic's
  actual protocol?

## 4. Surgical records

**What's built** (`SurgicalRecord`) — captured per surgery: surgeon and
assistant, start/end time, procedure, technique notes, findings,
pregnancy-or-cryptorchid status, suture type and size, closure notes, tattoo
location, additional procedures performed, complications, estimated blood
loss (mL), outcome, post-op orders, and a surgeon sign-off timestamp.

**Question:**
- Is anything missing that this clinic needs to document for a real HQHVSN
  surgical record, or anything here that's unnecessary?

---

Once each section above has a documented answer (even informally, by email),
that satisfies hard rule 6 for that workflow and it's cleared to go live for
real patients.
