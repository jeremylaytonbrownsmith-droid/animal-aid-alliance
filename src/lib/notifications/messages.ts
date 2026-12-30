export interface AppointmentConfirmationInput {
  ownerFirstName: string;
  patientName: string;
  appointmentType: string;
  scheduledDate: Date;
}

/** Pure. Kept separate from the send call so the exact wording is unit
 * tested without needing a fake sender or a database. */
export function composeAppointmentConfirmation(input: AppointmentConfirmationInput): { subject: string; body: string } {
  const dateStr = input.scheduledDate.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const typeLabel = input.appointmentType.replaceAll("_", " ").toLowerCase();

  return {
    subject: `Appointment confirmed for ${input.patientName}`,
    body: `Hi ${input.ownerFirstName}, this confirms ${input.patientName}'s ${typeLabel} appointment with Animal Aid Alliance on ${dateStr}. See you then!`,
  };
}
