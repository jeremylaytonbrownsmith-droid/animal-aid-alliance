# Open questions — blocked on Julie's specs

Nothing in this repo should be built against these assumptions. Confirm
with the client first; this just tracks what's unknown.

- **Scope**: does "EMR" mean a narrow medical-records tool, or something
  closer to Buzz's fuller shelter-management shape (intake, foster,
  adoption, medical, financial all together)? Her own word was "simple,"
  but that's the only signal so far.
- **Species/scale**: what animals, how many, how many staff/locations.
- **Existing systems**: is there a current EMR, spreadsheet, or donor-CRM
  in use today that this needs to replace or integrate with?
- **Fundraising tie-in**: confirmed as wanted (per Jeremy — "nice to have
  a portal... access some of that fundraising piece... how many pets come
  through from that fundraising perspective") but not yet confirmed by
  the client. What exactly should donors see — per-animal sponsorship,
  aggregate impact numbers, both?
- **Payment processor**: none chosen yet. Follow the same
  adapter-behind-an-interface pattern as both Second Chance apps so this
  isn't a rearchitecture later.
- **Legal/compliance**: animal medical records aren't HIPAA-covered, but
  check whether the client's state has its own veterinary-record
  requirements, and get the client's sign-off before any donor-facing
  claims about how funds are used (CLAUDE.md rule 6).
- **Aesthetic direction**: leaning toward Buzz Rescue Group's look (warm,
  card-based, modern) over OERCA's dated enterprise style — confirm once
  the client has a say, or brand assets exist.
