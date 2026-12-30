import type { StaffRole } from "@prisma/client";

/** Spec section 22: "restrict clinical orders, prescriptions and
 * signatures to authorized users." Only a veterinarian may sign off on
 * a clinical record — this is the gate CLAUDE.md hard rule 6 refers to
 * at the code level, independent of whether the record is real or
 * synthetic data. */
const CAN_SIGN_CLINICAL_RECORDS: StaffRole[] = ["VETERINARIAN", "CLINIC_DIRECTOR"];

/** Techs, assistants, and supervised students can carry out clinical
 * care (administer a drug, record monitoring vitals, staff recovery)
 * without being the one who signs the record. */
const CAN_PERFORM_CLINICAL_CARE: StaffRole[] = [
  "VETERINARIAN",
  "CLINIC_DIRECTOR",
  "REGISTERED_VET_TECH",
  "VET_ASSISTANT",
  "SUPERVISED_STUDENT",
];

/** Spec section 15 names a dedicated RECOVERY_VOLUNTEER role for staffing
 * recovery — recording vitals and observations, not clinical judgment
 * calls. Clearing a patient for discharge is a step up from that, so it
 * stays gated behind canPerformClinicalCare rather than this list. */
const CAN_STAFF_RECOVERY: StaffRole[] = [...CAN_PERFORM_CLINICAL_CARE, "RECOVERY_VOLUNTEER"];

/** Spec section 16 names DISCHARGE_VOLUNTEER for walking an owner
 * through paperwork and take-home instructions — not a clinical call. */
const CAN_STAFF_DISCHARGE: StaffRole[] = [...CAN_PERFORM_CLINICAL_CARE, "DISCHARGE_VOLUNTEER"];

/** Spec section 22 names a dedicated FINANCE_ADMINISTRATOR role. Unlike
 * the clinical gates above, being a system ADMINISTRATOR genuinely does
 * belong here — money/inventory administration is exactly what that
 * role exists for, which is the opposite distinction from clinical
 * signing (where ADMINISTRATOR is deliberately excluded). Covers
 * recording payments, inventory receiving/adjustment, and financial
 * reports. */
const CAN_MANAGE_FINANCE: StaffRole[] = ["FINANCE_ADMINISTRATOR", "CLINIC_DIRECTOR", "ADMINISTRATOR"];

export function canSignClinicalRecord(role: StaffRole): boolean {
  return CAN_SIGN_CLINICAL_RECORDS.includes(role);
}

export function canPerformClinicalCare(role: StaffRole): boolean {
  return CAN_PERFORM_CLINICAL_CARE.includes(role);
}

export function canStaffRecovery(role: StaffRole): boolean {
  return CAN_STAFF_RECOVERY.includes(role);
}

export function canStaffDischarge(role: StaffRole): boolean {
  return CAN_STAFF_DISCHARGE.includes(role);
}

export function canManageFinance(role: StaffRole): boolean {
  return CAN_MANAGE_FINANCE.includes(role);
}

/** Controlled-substance recordkeeping [UNVERIFIED — see DECISIONS.md,
 * spec section 19] spans two kinds of activity: logging use/waste at
 * the time a drug is actually handled (a clinical-care action) and
 * periodic count reconciliation (a finance/compliance action). Either
 * authorization is sufficient to write a log entry. */
export function canManageControlledSubstances(role: StaffRole): boolean {
  return canPerformClinicalCare(role) || canManageFinance(role);
}
