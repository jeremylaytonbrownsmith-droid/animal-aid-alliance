import { prisma } from "@/lib/prisma";

/** Every mutation that touches a medical record or money writes one of
 * these — who, what, when, before/after. Best-effort: a logging failure
 * should never block the real action it's recording. */
export async function logAction(input: {
  actorId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        before: input.before === undefined ? undefined : (input.before as object),
        after: input.after === undefined ? undefined : (input.after as object),
      },
    });
  } catch {
    // Best-effort — never let audit logging break the real action.
  }
}
