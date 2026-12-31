import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/forms/error-response";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { logAction } from "@/lib/audit";
import { checkAppointmentCapacity } from "@/lib/scheduling/capacity";
import { DEFAULT_DAILY_CAPACITY_PER_CATEGORY } from "@/lib/scheduling/capacity-config";
import { ConsoleNotificationSender } from "@/lib/notifications/adapter";
import { composeAppointmentConfirmation } from "@/lib/notifications/messages";

// No real email/SMS vendor is chosen yet (DECISIONS.md) — this logs to
// the server console instead of actually reaching the owner.
const notificationSender = new ConsoleNotificationSender();

const lineItemSchema = z.object({
  kind: z.enum(["service", "package"]),
  id: z.string(),
});

const bookingSchema = z.object({
  patientId: z.string().min(1),
  ownerId: z.string().min(1),
  clinicLocationId: z.string().min(1),
  appointmentType: z.enum(["SPAY", "NEUTER", "VACCINE", "MICROCHIP", "RECHECK"]),
  surgeryCategory: z.enum(["CANINE_SPAY", "CANINE_NEUTER", "FELINE_SPAY", "FELINE_NEUTER"]).optional(),
  scheduledDate: z.string().min(1),
  items: z.array(lineItemSchema).default([]),
  overrideCapacity: z.boolean().default(false),
});

export async function POST(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch {
    return errorResponse(request, "Sign in required", 401);
  }

  const body = await request.json().catch(() => null);
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(request, parsed.error.issues[0]?.message ?? "Invalid booking", 400);
  }
  const input = parsed.data;
  const scheduledDate = new Date(input.scheduledDate);
  if (Number.isNaN(scheduledDate.getTime())) {
    return errorResponse(request, "Invalid date", 400);
  }

  // Capacity check — only meaningful for surgery categories (spec
  // section 5's "capacity by category" is about spay/neuter slots).
  if (input.surgeryCategory) {
    const dayStart = new Date(scheduledDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    const bookedCount = await prisma.appointment.count({
      where: {
        clinicLocationId: input.clinicLocationId,
        surgeryCategory: input.surgeryCategory,
        scheduledDate: { gte: dayStart, lt: dayEnd },
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
      },
    });

    const capacityResult = checkAppointmentCapacity({
      bookedCount,
      capacity: DEFAULT_DAILY_CAPACITY_PER_CATEGORY,
      override: input.overrideCapacity,
    });
    if (!capacityResult.allowed) {
      return errorResponse(request, capacityResult.reason ?? "That day is full", 409);
    }
  }

  // Resolve selected services/packages to a price-snapshotted line-item
  // list — the catalog price can change later without altering what
  // this appointment was actually booked at.
  const serviceIds = input.items.filter((i) => i.kind === "service").map((i) => i.id);
  const packageIds = input.items.filter((i) => i.kind === "package").map((i) => i.id);
  const [services, packages] = await Promise.all([
    serviceIds.length ? prisma.service.findMany({ where: { id: { in: serviceIds } } }) : [],
    packageIds.length ? prisma.servicePackage.findMany({ where: { id: { in: packageIds } } }) : [],
  ]);

  const appointment = await prisma.$transaction(async (tx) => {
    const created = await tx.appointment.create({
      data: {
        patientId: input.patientId,
        ownerId: input.ownerId,
        clinicLocationId: input.clinicLocationId,
        appointmentType: input.appointmentType,
        surgeryCategory: input.surgeryCategory,
        scheduledDate,
      },
    });

    for (const service of services) {
      await tx.appointmentService.create({
        data: { appointmentId: created.id, serviceId: service.id, priceCentsAtBooking: service.priceCents },
      });
    }
    for (const pkg of packages) {
      await tx.appointmentService.create({
        data: { appointmentId: created.id, servicePackageId: pkg.id, priceCentsAtBooking: pkg.priceCents },
      });
    }

    return created;
  });

  await logAction({
    actorId: user.id,
    action: "APPOINTMENT_BOOKED",
    targetType: "Appointment",
    targetId: appointment.id,
    after: { patientId: input.patientId, scheduledDate: input.scheduledDate },
  });

  // Best-effort: a notification failure should never fail the booking
  // itself. Only sent when the owner actually consented to be contacted
  // (CLAUDE.md/spec section 3) and has a destination on file.
  const [owner, patient] = await Promise.all([
    prisma.owner.findUnique({ where: { id: input.ownerId } }),
    prisma.patient.findUnique({ where: { id: input.patientId } }),
  ]);
  if (owner?.communicationConsent && (owner.email || owner.primaryPhone) && patient) {
    try {
      const message = composeAppointmentConfirmation({
        ownerFirstName: owner.firstName,
        patientName: patient.name,
        appointmentType: input.appointmentType,
        scheduledDate,
      });
      await notificationSender.send({ to: { email: owner.email, phone: owner.primaryPhone }, ...message });
      await logAction({
        actorId: user.id,
        action: "APPOINTMENT_CONFIRMATION_SENT",
        targetType: "Appointment",
        targetId: appointment.id,
      });
    } catch {
      // Notification delivery is not load-bearing for the booking.
    }
  }

  return NextResponse.json({ appointmentId: appointment.id });
}
