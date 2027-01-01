import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

const STAFF_EMAIL = "staff@animal-aid-alliance.org";
const VET_EMAIL = "vet@animal-aid-alliance.org";

/** Moves an account from its old placeholder address to the new one. It stays
 * the same account, so its password and everything it signed are kept. */
async function renameLogin(from: string, to: string) {
  if (await prisma.appUser.findUnique({ where: { email: to } })) return;
  await prisma.appUser.updateMany({ where: { email: from }, data: { email: to } });
}

async function main() {
  const location = await prisma.clinicLocation.upsert({
    where: { id: "seed-main-clinic" },
    update: {},
    create: {
      id: "seed-main-clinic",
      name: "Main Clinic",
      city: "Durham",
      state: "NC",
    },
  });

  // Clears a placeholder that earlier versions of this script stored.
  await prisma.clinicLocation.updateMany({
    where: { id: location.id, phone: { startsWith: "[UNVERIFIED" } },
    data: { phone: null },
  });

  await renameLogin("admin@example.com", STAFF_EMAIL);
  await renameLogin("vet@example.com", VET_EMAIL);

  const admin = await prisma.appUser.upsert({
    where: { email: STAFF_EMAIL },
    update: {},
    create: {
      name: "Clinic Admin",
      email: STAFF_EMAIL,
      passwordHash: hashPassword(process.env.SEED_ADMIN_PASSWORD ?? "localdevpassword123"),
      role: "ADMINISTRATOR",
    },
  });

  // Seeded for local testing of clinical workflows, which per
  // src/lib/auth/permissions.ts require a VETERINARIAN/CLINIC_DIRECTOR
  // role to sign — not a real staff account.
  const vet = await prisma.appUser.upsert({
    where: { email: VET_EMAIL },
    update: {},
    create: {
      name: "Dr. Test Vet",
      email: VET_EMAIL,
      passwordHash: hashPassword(process.env.SEED_VET_PASSWORD ?? "localdevpassword123"),
      role: "VETERINARIAN",
    },
  });

  // Service catalog — synthetic prices/names for development, not what
  // the clinic actually charges. Confirm real pricing before using this
  // for anything but local testing (see DECISIONS.md: clinic fee $15 is
  // the only real figure from the spec; the rest here are placeholders).
  const services = await Promise.all(
    [
      { name: "Dog Spay", priceCents: 13800 },
      { name: "Dog Neuter", priceCents: 11800 },
      { name: "Cat Spay", priceCents: 9800 },
      { name: "Cat Neuter", priceCents: 7800 },
      { name: "Rabies 1 year vaccine", priceCents: 1500 },
      { name: "DA2PP - 1 year", priceCents: 1800 },
      { name: "Bordetella Vaccine", priceCents: 1800 },
      { name: "FeLV Vaccine", priceCents: 2200 },
      { name: "Flea Treatment", priceCents: 1200 },
      { name: "Microchip", priceCents: 2500 },
    ].map((s) =>
      prisma.service.upsert({
        where: { id: `seed-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` },
        update: {},
        create: { id: `seed-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, ...s },
      }),
    ),
  );

  const byName = (name: string) =>
    services.find((s) => s.id === `seed-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`)!;

  const puppyPackage = await prisma.servicePackage.upsert({
    where: { id: "seed-puppy-package" },
    update: {},
    create: { id: "seed-puppy-package", name: "Puppy Package", priceCents: 6500 },
  });

  for (const name of ["Bordetella Vaccine", "DA2PP - 1 year", "Rabies 1 year vaccine", "Flea Treatment"]) {
    await prisma.servicePackageItem.upsert({
      where: { packageId_serviceId: { packageId: puppyPackage.id, serviceId: byName(name).id } },
      update: {},
      create: { packageId: puppyPackage.id, serviceId: byName(name).id },
    });
  }

  // Synthetic medication catalog for local testing of the prescriptions
  // workflow — not a real formulary. Buprenorphine seeded as a controlled
  // substance specifically to exercise that gate (CLAUDE.md hard rule 6).
  const medications = await Promise.all(
    [
      { genericName: "Carprofen", brandName: "Rimadyl", drugClass: "NSAID", controlledSubstance: false },
      { genericName: "Meloxicam", brandName: "Metacam", drugClass: "NSAID", controlledSubstance: false },
      { genericName: "Amoxicillin-clavulanate", brandName: "Clavamox", drugClass: "Antibiotic", controlledSubstance: false },
      { genericName: "Maropitant", brandName: "Cerenia", drugClass: "Antiemetic", controlledSubstance: false },
      { genericName: "Buprenorphine", brandName: "Simbadol", drugClass: "Opioid analgesic", controlledSubstance: true },
    ].map((m) =>
      prisma.medication.upsert({
        where: { id: `seed-${m.genericName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` },
        update: {},
        create: { id: `seed-${m.genericName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, ...m },
      }),
    ),
  );

  // Earlier versions of this script mixed capitalization in these names.
  // Only the wording changes, and only where it is still the old one.
  const renamed: [string, string][] = [
    ["Dog Spay", "Dog spay"],
    ["Dog Neuter", "Dog neuter"],
    ["Cat Spay", "Cat spay"],
    ["Cat Neuter", "Cat neuter"],
    ["Rabies 1 year vaccine", "Rabies vaccine (1 year)"],
    ["DA2PP - 1 year", "DA2PP vaccine (1 year)"],
    ["Bordetella Vaccine", "Bordetella vaccine"],
    ["FeLV Vaccine", "FeLV vaccine"],
    ["Flea Treatment", "Flea treatment"],
    ["Puppy Package", "Puppy package"],
  ];
  for (const [from, to] of renamed) {
    await prisma.service.updateMany({ where: { id: { startsWith: "seed-" }, name: from }, data: { name: to } });
    await prisma.servicePackage.updateMany({ where: { id: { startsWith: "seed-" }, name: from }, data: { name: to } });
  }

  console.log("Seeded:", {
    location: location.name,
    admin: admin.email,
    vet: vet.email,
    services: services.length,
    medications: medications.length,
    package: puppyPackage.name,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
