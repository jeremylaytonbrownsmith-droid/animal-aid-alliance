/** Codes whose plain-English form isn't just the words with spaces. */
const SPECIAL: Record<string, string> = {
  PRE_OP: "Pre-op",
  NO_SHOW: "No-show",
  VACCINATION_MICROCHIP: "Vaccination/microchip",
  FVRCP: "FVRCP",
  DAPP_DHPP: "DAPP/DHPP",
  FELV: "FeLV",
};

/** Turns a stored code into words for the screen:
 * READY_FOR_DISCHARGE becomes "Ready for discharge". */
export function toLabel(code: string): string {
  if (SPECIAL[code]) return SPECIAL[code];
  const words = code.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
