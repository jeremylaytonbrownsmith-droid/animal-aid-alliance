/** Fictional clinic data for the hosted demo. Runs only when SEED_DEMO_DATA
 * is "true" (set in vercel.json); remove that before any real use. */
import { randomBytes } from "node:crypto";
import { Prisma, PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { calculateDose, poundsToKg } from "../src/lib/anesthesia/dosing";
import { DEMO_TODAY_PREFIX, DEMO_UPCOMING_PREFIX, minutesInStage } from "../src/lib/demo/demo-day";
import { CLINIC_TIME_ZONE } from "../src/lib/time/clinic-time";

process.env.TZ = CLINIC_TIME_ZONE;

const prisma = new PrismaClient();
const NOTE = "Demo record — not a real person or animal.";
const LOCATION = "seed-main-clinic";
const TECH = "demo-staff-tech";
const VOLUNTEER = "demo-staff-volunteer";

type Pet = {
  owner: [first: string, last: string, city: string];
  name: string;
  species: "CANINE" | "FELINE";
  breed: string;
  color: string;
  sex: "male" | "female";
  weightLb: number;
  ageMonths: number;
  medical?: string;
  allergy?: string;
  behavior?: string;
};

const PETS: Record<string, Pet> = {
  biscuit: { owner: ["Dana", "Whitfield", "Durham"], name: "Biscuit", species: "CANINE", breed: "Beagle mix", color: "Tan and white", sex: "male", weightLb: 28, ageMonths: 14 },
  juniper: { owner: ["Marcus", "Bell", "Raleigh"], name: "Juniper", species: "FELINE", breed: "Domestic shorthair", color: "Gray tabby", sex: "female", weightLb: 7.5, ageMonths: 8 },
  moose: { owner: ["Priya", "Raman", "Cary"], name: "Moose", species: "CANINE", breed: "Labrador mix", color: "Chocolate", sex: "male", weightLb: 68, ageMonths: 24, behavior: "Nervous around other large dogs — kennel separately" },
  clementine: { owner: ["Theo", "Alvarez", "Durham"], name: "Clementine", species: "FELINE", breed: "Domestic longhair", color: "Orange", sex: "female", weightLb: 8.2, ageMonths: 11 },
  waffles: { owner: ["Renee", "Coble", "Chapel Hill"], name: "Waffles", species: "CANINE", breed: "Terrier mix", color: "Brindle", sex: "female", weightLb: 22, ageMonths: 18 },
  pepper: { owner: ["Owen", "Tran", "Hillsborough"], name: "Pepper", species: "FELINE", breed: "Domestic shorthair", color: "Black", sex: "male", weightLb: 9.4, ageMonths: 10 },
  olive: { owner: ["Simone", "Harker", "Durham"], name: "Olive", species: "CANINE", breed: "Hound mix", color: "Tricolor", sex: "female", weightLb: 41, ageMonths: 20, allergy: "Hives after a prior antibiotic (owner unsure which)" },
  gus: { owner: ["Leah", "Dorsey", "Garner"], name: "Gus", species: "CANINE", breed: "Pit bull mix", color: "Blue and white", sex: "male", weightLb: 55, ageMonths: 30, medical: "Heart murmur noted at a prior visit" },
  noodle: { owner: ["Caleb", "Stroud", "Wake Forest"], name: "Noodle", species: "CANINE", breed: "Dachshund mix", color: "Red", sex: "male", weightLb: 14, ageMonths: 9 },
  pickles: { owner: ["Anita", "Moreno", "Durham"], name: "Pickles", species: "FELINE", breed: "Domestic shorthair", color: "Tuxedo", sex: "male", weightLb: 10.1, ageMonths: 13 },
  hazel: { owner: ["Joel", "Kimball", "Apex"], name: "Hazel", species: "FELINE", breed: "Tortoiseshell", color: "Black and orange", sex: "female", weightLb: 7.9, ageMonths: 16 },
  ranger: { owner: ["Fern", "Oakley", "Mebane"], name: "Ranger", species: "CANINE", breed: "Shepherd mix", color: "Black and tan", sex: "male", weightLb: 62, ageMonths: 28 },
  poppy: { owner: ["Iris", "Delacroix", "Raleigh"], name: "Poppy", species: "CANINE", breed: "Boxer mix", color: "Fawn", sex: "female", weightLb: 48, ageMonths: 22 },
  mochi: { owner: ["Wes", "Nakamura", "Cary"], name: "Mochi", species: "FELINE", breed: "Siamese mix", color: "Seal point", sex: "female", weightLb: 6.8, ageMonths: 9 },
  tucker: { owner: ["Bridget", "Sloan", "Durham"], name: "Tucker", species: "CANINE", breed: "Retriever mix", color: "Golden", sex: "male", weightLb: 58, ageMonths: 26 },
  luna: { owner: ["Andre", "Pruitt", "Burlington"], name: "Luna", species: "CANINE", breed: "Husky mix", color: "Gray and white", sex: "female", weightLb: 44, ageMonths: 19 },
};

type Stage =
  | "SCHEDULED" | "CHECKED_IN" | "PRE_OP" | "ANESTHESIA" | "SURGERY" | "VACCINATION_MICROCHIP"
  | "RECOVERY" | "READY_FOR_DISCHARGE" | "DISCHARGED" | "MEDICAL_HOLD" | "CANCELLED" | "NO_SHOW";
type Kind = "FIX" | "VACCINE" | "MICROCHIP" | "RECHECK";
type Visit = {
  id: string;
  pet: string;
  kind: Kind;
  day: number;
  time: [hour: number, minute: number];
  status: Stage;
  extras?: string[];
  complicated?: boolean;
  declined?: boolean;
};

const today = (n: number, rest: Omit<Visit, "id" | "day">): Visit => ({ id: `${DEMO_TODAY_PREFIX}${String(n).padStart(2, "0")}`, day: 0, ...rest });
const upcoming = (n: number, rest: Omit<Visit, "id" | "status">): Visit => ({ id: `${DEMO_UPCOMING_PREFIX}${n}`, status: "SCHEDULED", ...rest });
const past = (n: number, rest: Omit<Visit, "id" | "status"> & { status?: Stage }): Visit => ({ id: `demo-past-${String(n).padStart(2, "0")}`, status: "DISCHARGED", ...rest });

const RABIES = "Rabies 1 year vaccine";
const DAPP = "DA2PP - 1 year";

const VISITS: Visit[] = [
  today(1, { pet: "biscuit", kind: "FIX", time: [7, 30], status: "READY_FOR_DISCHARGE", extras: ["Flea Treatment"] }),
  today(2, { pet: "juniper", kind: "FIX", time: [7, 45], status: "RECOVERY", extras: ["Flea Treatment"] }),
  today(3, { pet: "moose", kind: "FIX", time: [8, 0], status: "SURGERY", extras: [RABIES] }),
  today(4, { pet: "clementine", kind: "FIX", time: [8, 15], status: "ANESTHESIA", extras: ["FeLV Vaccine"] }),
  today(5, { pet: "waffles", kind: "FIX", time: [8, 30], status: "PRE_OP" }),
  today(6, { pet: "pepper", kind: "FIX", time: [8, 45], status: "CHECKED_IN", extras: ["Flea Treatment"] }),
  today(7, { pet: "gus", kind: "FIX", time: [9, 0], status: "MEDICAL_HOLD" }),
  today(8, { pet: "olive", kind: "VACCINE", time: [10, 0], status: "VACCINATION_MICROCHIP", extras: [RABIES, DAPP] }),
  today(9, { pet: "noodle", kind: "FIX", time: [13, 0], status: "SCHEDULED", extras: ["Microchip"] }),

  upcoming(1, { pet: "pickles", kind: "FIX", day: 4, time: [8, 0], extras: [RABIES] }),
  upcoming(2, { pet: "hazel", kind: "FIX", day: 5, time: [8, 15] }),
  upcoming(3, { pet: "luna", kind: "RECHECK", day: 4, time: [11, 0] }),
  upcoming(4, { pet: "ranger", kind: "VACCINE", day: 6, time: [9, 30], extras: [DAPP] }),

  past(1, { pet: "luna", kind: "FIX", day: -7, time: [8, 0], extras: [RABIES, "Microchip"], complicated: true }),
  past(2, { pet: "poppy", kind: "FIX", day: -9, time: [8, 30], extras: [RABIES] }),
  past(3, { pet: "mochi", kind: "FIX", day: -13, time: [8, 15], extras: ["FeLV Vaccine"] }),
  past(4, { pet: "tucker", kind: "VACCINE", day: -16, time: [10, 0], extras: [RABIES, DAPP] }),
  past(5, { pet: "pickles", kind: "VACCINE", day: -20, time: [10, 30], status: "NO_SHOW", extras: ["FeLV Vaccine"] }),
  past(6, { pet: "gus", kind: "FIX", day: -27, time: [9, 0], status: "CANCELLED", declined: true }),
  past(7, { pet: "ranger", kind: "FIX", day: -38, time: [8, 0], extras: [RABIES, "Microchip"] }),
  past(8, { pet: "hazel", kind: "VACCINE", day: -45, time: [10, 0], extras: [RABIES] }),
  past(9, { pet: "poppy", kind: "MICROCHIP", day: -59, time: [11, 0] }),
  past(10, { pet: "tucker", kind: "FIX", day: -72, time: [8, 0], extras: ["Microchip"] }),
  past(11, { pet: "tucker", kind: "RECHECK", day: -62, time: [11, 30] }),
  past(12, { pet: "olive", kind: "VACCINE", day: -101, time: [10, 0], extras: ["Bordetella Vaccine"] }),
  past(13, { pet: "ranger", kind: "VACCINE", day: -122, time: [9, 30], extras: ["Bordetella Vaccine"] }),
];

const VACCINES: Record<string, { type: "RABIES" | "DAPP_DHPP" | "BORDETELLA" | "FELV"; product: string }> = {
  [RABIES]: { type: "RABIES", product: "Rabies vaccine (demo)" },
  [DAPP]: { type: "DAPP_DHPP", product: "DA2PP vaccine (demo)" },
  "Bordetella Vaccine": { type: "BORDETELLA", product: "Bordetella vaccine (demo)" },
  "FeLV Vaccine": { type: "FELV", product: "FeLV vaccine (demo)" },
};

const STAGE_ORDER: Stage[] = ["SCHEDULED", "CHECKED_IN", "PRE_OP", "ANESTHESIA", "SURGERY", "VACCINATION_MICROCHIP", "RECOVERY", "READY_FOR_DISCHARGE", "DISCHARGED"];

const midnight = new Date();
midnight.setHours(0, 0, 0, 0);
const at = (day: number, hour: number, minute = 0) =>
  new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate() + day, hour, minute);
const slug = (name: string) => `seed-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

async function main() {
  if (process.env.SEED_DEMO_DATA !== "true") return;
  if (await prisma.owner.findFirst({ where: { id: { startsWith: "demo-owner-" } }, select: { id: true } })) {
    console.log("Demo data already present — left as is.");
    return;
  }

  const [admin, vet, services] = await Promise.all([
    prisma.appUser.findUniqueOrThrow({ where: { email: "staff@animal-aid-alliance.org" } }),
    prisma.appUser.findUniqueOrThrow({ where: { email: "vet@animal-aid-alliance.org" } }),
    prisma.service.findMany({ where: { id: { startsWith: "seed-" } } }),
  ]);
  const price = (name: string) => services.find((s) => s.id === slug(name))!.priceCents;

  // Random, discarded passwords: these names appear on records but can't sign in.
  const staff: Prisma.AppUserCreateManyInput[] = [
    { id: TECH, name: "Sample Vet Tech", email: "demo-tech@example.com", role: "REGISTERED_VET_TECH", passwordHash: hashPassword(randomBytes(32).toString("hex")) },
    { id: VOLUNTEER, name: "Sample Volunteer", email: "demo-volunteer@example.com", role: "CHECKIN_VOLUNTEER", passwordHash: hashPassword(randomBytes(32).toString("hex")) },
  ];

  const owners: Prisma.OwnerCreateManyInput[] = [];
  const patients: Prisma.PatientCreateManyInput[] = [];
  const appointments: Prisma.AppointmentCreateManyInput[] = [];
  const charges: Prisma.AppointmentServiceCreateManyInput[] = [];
  const checkIns: Prisma.CheckInRecordCreateManyInput[] = [];
  const exams: Prisma.PreOpExamCreateManyInput[] = [];
  const anesthesia: Prisma.AnesthesiaRecordCreateManyInput[] = [];
  const drugs: Prisma.AnesthesiaDrugEntryCreateManyInput[] = [];
  const monitoring: Prisma.AnesthesiaMonitoringEntryCreateManyInput[] = [];
  const surgeries: Prisma.SurgicalRecordCreateManyInput[] = [];
  const vaccinations: Prisma.VaccinationRecordCreateManyInput[] = [];
  const certificates: Prisma.RabiesCertificateCreateManyInput[] = [];
  const microchips: Prisma.MicrochipRecordCreateManyInput[] = [];
  const prescriptions: Prisma.PrescriptionCreateManyInput[] = [];
  const recoveries: Prisma.RecoveryRecordCreateManyInput[] = [];
  const discharges: Prisma.DischargeRecordCreateManyInput[] = [];
  const payments: Prisma.PaymentCreateManyInput[] = [];

  const chips = new Map<string, string>();
  const fixed = new Set<string>();
  let openIndex = 0;

  // Oldest first, so a microchip placed at one visit is on file for later ones.
  for (const v of [...VISITS].sort((a, b) => a.day - b.day)) {
    const pet = PETS[v.pet];
    const kg = poundsToKg(pet.weightLb);
    const dog = pet.species === "CANINE";
    const spay = pet.sex === "female";
    const [hour, minute] = v.time;
    const after = (minutes: number) => at(v.day, hour, minute + minutes);
    const done = v.status === "DISCHARGED";
    const reached = (stage: Stage) => STAGE_ORDER.indexOf(v.status) >= STAGE_ORDER.indexOf(stage);
    const arrived = !v.declined && (reached("CHECKED_IN") || v.status === "MEDICAL_HOLD");
    const surgical = v.kind === "FIX";
    const patientId = `demo-patient-${v.pet}`;
    const base = `${dog ? "Dog" : "Cat"} ${spay ? "Spay" : "Neuter"}`;
    const lines = [...(surgical ? [base] : []), ...(v.kind === "MICROCHIP" ? ["Microchip"] : []), ...(v.extras ?? [])];
    const open = arrived && !done;

    appointments.push({
      id: v.id,
      clinicLocationId: LOCATION,
      patientId,
      ownerId: `demo-owner-${v.pet}`,
      appointmentType: surgical ? (spay ? "SPAY" : "NEUTER") : (v.kind as "VACCINE" | "MICROCHIP" | "RECHECK"),
      surgeryCategory: surgical ? (`${pet.species}_${spay ? "SPAY" : "NEUTER"}` as "CANINE_SPAY") : null,
      scheduledDate: after(0),
      assignedVeterinarianId: vet.id,
      status: v.status,
      statusChangedAt: open ? new Date(Date.now() - minutesInStage(openIndex++) * 60_000) : done ? after(420) : at(v.day - 7, 12),
      cancellationReason: v.declined ? "Heart murmur found at pre-op exam — referred for a cardiac workup first" : null,
      noShowAt: v.status === "NO_SHOW" ? after(60) : null,
      createdAt: at(v.day - 10, 12),
    });
    lines.forEach((name, i) =>
      charges.push({ id: `demo-charge-${v.id}-${i}`, appointmentId: v.id, serviceId: slug(name), priceCentsAtBooking: price(name) }),
    );

    const total = lines.reduce((sum, name) => sum + price(name), 0);
    const paid = arrived && total > 0 && v.status !== "MEDICAL_HOLD" && v.pet !== "pepper";
    if (paid) {
      const partial = v.pet === "waffles";
      payments.push({
        id: `demo-payment-${v.id}`,
        appointmentId: v.id,
        amountCents: partial ? 5000 : total,
        method: v.pet === "mochi" ? "WAIVED" : v.pet === "ranger" ? "CASH" : v.pet === "poppy" ? "CHECK" : "CARD",
        collectedByStaffId: admin.id,
        collectedAt: after(5),
        createdAt: after(5),
      });
    }

    if (arrived) {
      checkIns.push({
        id: `demo-checkin-${v.id}`,
        appointmentId: v.id,
        arrivedAt: after(0),
        staffId: VOLUNTEER,
        identityVerified: true,
        consentCompleted: true,
        priorRecordReviewed: true,
        lastFoodAt: surgical ? at(v.day - 1, 20) : null,
        measuredWeightLb: pet.weightLb,
        existingMicrochipScanned: true,
        existingMicrochipNumber: chips.get(v.pet) ?? null,
        crateAssignment: `${dog ? "D" : "C"}${Number(v.id.slice(-2)) || 1}`,
        belongingsNotes: dog ? "Leash and collar" : "Carrier and towel",
        paymentStatus: paid ? (v.pet === "waffles" ? "owes" : "paid") : "owes",
      });
    }

    const held = v.status === "MEDICAL_HOLD";
    if (surgical && (held || v.declined || (arrived && reached("ANESTHESIA")))) {
      const murmur = held || v.declined;
      exams.push({
        id: `demo-exam-${v.id}`,
        appointmentId: v.id,
        examVeterinarianId: vet.id,
        examTime: after(30),
        weightLb: pet.weightLb,
        temperatureF: 101.4,
        pulseBpm: dog ? 104 : 180,
        respiratoryRate: 24,
        tpr: "NORMAL",
        subjective: "NORMAL",
        objective: murmur ? "ABNORMAL" : "NORMAL",
        mucousMembranes: "Pink, moist",
        capillaryRefill: "< 2 seconds",
        hydration: "Normal",
        bodyConditionScore: 5,
        heartLungAssessment: murmur ? "Heart murmur heard; lungs clear" : "Normal heart and lung sounds",
        abnormalitiesNotes: murmur ? "Heart murmur" : null,
        asaRiskClass: murmur ? 3 : 1,
        decision: v.declined ? "DECLINED" : held ? "DEFERRED" : "APPROVED",
        decisionReason: v.declined ? "Referred for a cardiac workup" : held ? "Waiting on cardiology results before anesthesia" : null,
        veterinarianSignedAt: after(40),
      });
    }

    if (surgical && arrived && reached("ANESTHESIA")) {
      anesthesia.push({ id: `demo-anes-${v.id}`, appointmentId: v.id, prescribingVeterinarianId: vet.id, notes: "Demo entry — not a treatment protocol." });
      [
        { name: "Dexmedetomidine", perKg: 0.01, mgPerMl: 0.5 },
        { name: "Ketamine", perKg: 5, mgPerMl: 100 },
        { name: "Butorphanol", perKg: 0.2, mgPerMl: 10 },
      ].forEach((d, i) => {
        const dose = calculateDose({ weightKg: kg, dosePerKgMg: d.perKg, concentrationMgPerMl: d.mgPerMl });
        drugs.push({
          id: `demo-drug${i}-${v.id}`,
          anesthesiaRecordId: `demo-anes-${v.id}`,
          medicationName: d.name,
          concentration: `${d.mgPerMl} mg/mL`,
          prescribedDose: d.perKg,
          calculatedDose: dose.doseMg,
          calculatedVolume: dose.volumeMl,
          actualDose: dose.doseMg,
          actualVolume: dose.volumeMl,
          route: "IM",
          administeredAt: after(60),
          administeringStaffId: TECH,
          verifiedByStaffId: vet.id,
          lotNumber: "DEMO-LOT",
        });
      });
      [70, 80, 90].slice(0, reached("SURGERY") ? 3 : 1).forEach((m, i) =>
        monitoring.push({
          id: `demo-mon${i}-${v.id}`,
          anesthesiaRecordId: `demo-anes-${v.id}`,
          recordedAt: after(m),
          heartRate: (dog ? 92 : 148) + i * 3,
          respiratoryRate: 14 + i,
          spo2: 98,
          endTidalCo2: 38 + i,
          temperatureF: 100.2 - i * 0.3,
          depth: "Surgical plane",
          oxygenFlow: 1,
          inhalantConcentration: 2,
        }),
      );
    }

    if (surgical && arrived && reached("RECOVERY")) {
      fixed.add(v.pet);
      surgeries.push({
        id: `demo-surgery-${v.id}`,
        appointmentId: v.id,
        surgeonId: vet.id,
        assistantId: TECH,
        procedure: spay ? "Ovariohysterectomy" : "Orchiectomy",
        surgeryStartAt: after(85),
        surgeryEndAt: after(spay ? 115 : 100),
        findings: "Normal anatomy",
        closureNotes: spay ? "Three-layer closure, intradermal skin" : "Routine closure",
        sutureType: "Absorbable monofilament",
        sutureSize: dog ? "2-0" : "3-0",
        tattooLocation: "Ventral midline",
        complications: v.complicated ? "Minor incision bleeding, controlled before closure" : null,
        outcome: v.complicated ? "COMPLICATED" : "UNEVENTFUL",
        postOpOrders: "Cone for 10 days, leash walks or quiet indoor rest only",
        surgeonSignedAt: after(120),
      });
      const cleared = reached("READY_FOR_DISCHARGE");
      recoveries.push({
        id: `demo-recovery-${v.id}`,
        appointmentId: v.id,
        recoveryArrivalAt: after(120),
        staffId: TECH,
        extubatedAt: after(125),
        painScore: 1,
        incisionNotes: "Clean and dry",
        alertnessMobilityNotes: cleared ? "Bright, alert, walking normally" : "Waking up, resting quietly",
        clearedForDischargeAt: cleared ? after(300) : null,
        clearedByStaffId: cleared ? TECH : null,
      });
      if (dog && cleared) {
        // Nearest half of a 25 mg tablet.
        const mg = Math.max(12.5, Math.floor((kg * 2.2) / 12.5) * 12.5);
        prescriptions.push({
          id: `demo-rx-${v.id}`,
          appointmentId: v.id,
          patientId,
          medicationId: "seed-carprofen",
          strength: "25 mg tablet",
          dose: `${mg} mg`,
          route: "By mouth",
          frequency: "every 12 hours",
          duration: "3 days",
          quantity: `${(mg / 25) * 6} tablets`,
          startAt: after(720),
          ownerInstructions: "Give with food. Demo label — not for a real patient.",
          prescribingVeterinarianId: vet.id,
          dispensingStaffId: TECH,
          dispensedAt: after(310),
          createdAt: after(305),
        });
      }
    }

    if (done) {
      const vaccinated = after(surgical ? 105 : 20);
      for (const name of v.extras ?? []) {
        const vaccine = VACCINES[name];
        if (!vaccine) continue;
        const id = `demo-vax-${v.id}-${vaccine.type.toLowerCase()}`;
        const nextYear = new Date(vaccinated.getFullYear() + 1, vaccinated.getMonth(), vaccinated.getDate());
        vaccinations.push({
          id,
          patientId,
          appointmentId: v.id,
          vaccineType: vaccine.type,
          product: vaccine.product,
          manufacturer: "Sample manufacturer",
          lotSerial: "DEMO-LOT",
          expirationDate: at(365, 0),
          administrationDate: vaccinated,
          dose: "1 mL",
          route: "SQ",
          site: vaccine.type === "RABIES" ? "Right rear leg" : "Right shoulder",
          doseType: "INITIAL",
          durationMonths: 12,
          nextDueDate: nextYear,
          administeringStaffId: TECH,
          supervisingVeterinarianId: vet.id,
        });
        if (vaccine.type === "RABIES") {
          certificates.push({
            id: `demo-cert-${v.id}`,
            vaccinationRecordId: id,
            certificateNumber: `DEMO-${v.id.slice(-2)}`,
            tagNumber: `DEMO-TAG-${v.id.slice(-2)}`,
            legalExpiresAt: nextYear,
            issuedAt: vaccinated,
          });
        }
      }
      if (lines.includes("Microchip")) {
        // 999 is the ISO 11784 prefix reserved for test transponders.
        const chip = `999000000000${String(100 + microchips.length)}`;
        chips.set(v.pet, chip);
        microchips.push({
          id: `demo-chip-${v.id}`,
          patientId,
          appointmentId: v.id,
          chipNumber: chip,
          manufacturer: "Sample manufacturer",
          implantedAt: vaccinated,
          implantationSite: "Between the shoulder blades",
          staffId: TECH,
          postImplantScanVerified: true,
          registrationStatus: "Pending",
        });
      }
      discharges.push({
        id: `demo-discharge-${v.id}`,
        appointmentId: v.id,
        generatedAt: after(415),
        acknowledgedAt: after(420),
        acknowledgedByName: `${pet.owner[0]} ${pet.owner[1]}`,
      });
    }
  }

  Object.entries(PETS).forEach(([key, pet], i) => {
    const [firstName, lastName, city] = pet.owner;
    const firstVisit = Math.min(...VISITS.filter((v) => v.pet === key).map((v) => v.day));
    const createdAt = at(Math.min(firstVisit, 0) - 10, 12);
    owners.push({
      id: `demo-owner-${key}`,
      firstName,
      lastName,
      street: `${100 + i} Sample Street`,
      city,
      state: "NC",
      primaryPhone: `919-555-01${String(10 + i)}`,
      email: `${firstName}.${lastName}@example.com`.toLowerCase(),
      preferredCommunication: ["text", "email", "phone"][i % 3],
      communicationConsent: true,
      notes: NOTE,
      createdAt,
    });
    patients.push({
      id: `demo-patient-${key}`,
      ownerId: `demo-owner-${key}`,
      name: pet.name,
      species: pet.species,
      primaryBreed: pet.breed,
      color: pet.color,
      sex: pet.sex,
      reproductiveStatus: fixed.has(key) ? (pet.sex === "female" ? "SPAYED" : "NEUTERED") : "INTACT",
      birthDateEstimated: new Date(midnight.getFullYear(), midnight.getMonth() - pet.ageMonths, 1),
      weightLb: pet.weightLb,
      weightKg: poundsToKg(pet.weightLb),
      microchipNumber: chips.get(key) ?? null,
      ownershipStatus: "owned",
      medicalAlerts: pet.medical ?? null,
      allergyAlerts: pet.allergy ?? null,
      behavioralAlerts: pet.behavior ?? null,
      createdAt,
    });
  });

  const stock: [key: string, name: string, unit: string, received: number, used: number, wasted: number, reorder: number, controlled: boolean, medicationId?: string][] = [
    ["ketamine", "Ketamine 100 mg/mL", "mL", 100, 34, 1, 25, true],
    ["buprenorphine", "Buprenorphine", "mL", 30, 21, 1, 10, true, "seed-buprenorphine"],
    ["carprofen", "Carprofen 25 mg", "tablets", 500, 142, 0, 100, false, "seed-carprofen"],
    ["rabies", "Rabies vaccine", "doses", 100, 63, 0, 25, false],
    ["microchips", "Microchips", "units", 50, 42, 0, 10, false],
    ["cones", "Recovery cones (small)", "units", 60, 28, 0, 15, false],
  ];
  const items: Prisma.InventoryItemCreateManyInput[] = [];
  const movements: Prisma.InventoryTransactionCreateManyInput[] = [];
  for (const [key, name, unit, received, used, wasted, reorder, controlled, medicationId] of stock) {
    const inventoryItemId = `demo-stock-${key}`;
    items.push({ id: inventoryItemId, clinicLocationId: LOCATION, name, unit, quantityOnHand: received - used - wasted, reorderThresholdQty: reorder, controlledSubstance: controlled, medicationId });
    movements.push({ id: `${inventoryItemId}-in`, inventoryItemId, type: "RECEIVED", quantity: received, quantityOnHandAfter: received, performedByStaffId: admin.id, reason: "Demo opening stock", createdAt: at(-60, 9) });
    movements.push({ id: `${inventoryItemId}-used`, inventoryItemId, type: "USED", quantity: -used, quantityOnHandAfter: received - used, performedByStaffId: TECH, reason: "Clinic use to date", createdAt: at(-9, 16) });
    if (wasted) movements.push({ id: `${inventoryItemId}-waste`, inventoryItemId, type: "WASTED", quantity: -wasted, quantityOnHandAfter: received - used - wasted, performedByStaffId: TECH, witnessedByStaffId: vet.id, reason: "Leftover in vial", createdAt: at(-7, 16) });
  }

  const intake: Prisma.OnlineRegistrationSubmissionCreateManyInput[] = [
    ["Nora", "Vance", "Sprout", "CANINE"],
    ["Eli", "Marsh", "Beans", "FELINE"],
  ].map(([first, last, petName, species], i) => ({
    id: `demo-intake-${i + 1}`,
    source: "JOTFORM" as const,
    externalSubmissionId: `demo-submission-${i + 1}`,
    rawPayload: { note: NOTE, owner: `${first} ${last}`, pet: petName, species },
    parsedOwnerFirstName: first,
    parsedOwnerLastName: last,
    parsedEmail: `${first}.${last}@example.com`.toLowerCase(),
    parsedPhone: `919-555-01${90 + i}`,
    parsedPatientName: petName,
    parsedSpecies: species,
    unmappedFieldKeys: [],
  }));

  await prisma.$transaction([
    prisma.appUser.createMany({ data: staff }),
    prisma.owner.createMany({ data: owners }),
    prisma.patient.createMany({ data: patients }),
    prisma.appointment.createMany({ data: appointments }),
    prisma.appointmentService.createMany({ data: charges }),
    prisma.checkInRecord.createMany({ data: checkIns }),
    prisma.preOpExam.createMany({ data: exams }),
    prisma.anesthesiaRecord.createMany({ data: anesthesia }),
    prisma.anesthesiaDrugEntry.createMany({ data: drugs }),
    prisma.anesthesiaMonitoringEntry.createMany({ data: monitoring }),
    prisma.surgicalRecord.createMany({ data: surgeries }),
    prisma.vaccinationRecord.createMany({ data: vaccinations }),
    prisma.rabiesCertificate.createMany({ data: certificates }),
    prisma.microchipRecord.createMany({ data: microchips }),
    prisma.recoveryRecord.createMany({ data: recoveries }),
    prisma.prescription.createMany({ data: prescriptions }),
    prisma.dischargeRecord.createMany({ data: discharges }),
    prisma.payment.createMany({ data: payments }),
    prisma.complicationFollowUp.create({
      data: {
        id: "demo-followup-luna",
        patientId: "demo-patient-luna",
        contactMethod: "phone",
        contactAt: at(-3, 14),
        ownerConcerns: "Slight redness around the incision",
        complicationType: "Incision irritation",
        severity: "mild",
        veterinarianRecommendations: "Keep the cone on; recheck visit booked",
      },
    }),
    prisma.inventoryItem.createMany({ data: items }),
    prisma.inventoryTransaction.createMany({ data: movements }),
    prisma.onlineRegistrationSubmission.createMany({ data: intake }),
    prisma.auditLog.create({
      data: { actorId: admin.id, action: "DEMO_DATA_SEEDED", targetType: "Patient", after: { patients: patients.length, appointments: appointments.length } },
    }),
  ]);
  console.log("Demo data seeded:", { pets: patients.length, appointments: appointments.length, payments: payments.length });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
