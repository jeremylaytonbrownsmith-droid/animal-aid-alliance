/** The two sides of the sign-in page. This only changes the wording: what
 * someone can do is decided by their account's role, never by which side
 * they signed in from. */
export const AREAS = {
  staff: {
    label: "Clinic staff",
    welcome: "Sign in to view today’s schedule.",
    button: "Sign in as staff",
  },
  vet: {
    label: "Veterinarians",
    welcome: "Sign in to view patient records.",
    button: "Sign in as a veterinarian",
  },
} as const;

export type SignInArea = keyof typeof AREAS;

export function parseArea(value: unknown): SignInArea {
  return value === "vet" ? "vet" : "staff";
}
