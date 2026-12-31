import { prisma } from "@/lib/prisma";

let seeded = false;

/** True when the fictional demo records are in this database. Remembered
 * once true, since those rows are never deleted. */
export async function isDemoSite(): Promise<boolean> {
  if (!seeded) {
    const owner = await prisma.owner.findFirst({ where: { id: { startsWith: "demo-owner-" } }, select: { id: true } });
    seeded = owner !== null;
  }
  return seeded;
}
