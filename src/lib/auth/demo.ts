/** Seeded demonstration personas. Their credentials are intentionally public. */
export const DEMO_PASSWORD = "demo-account-2026";

export const DEMO_PERSONAS = {
  ledgerly: { email: "ledgerly.demo@example.com", name: "Lee Demo", label: "Household finances" },
  "careflow-patient": { email: "patient.demo@example.com", name: "Pat Demo", label: "Patient" },
  "careflow-provider": { email: "provider.demo@example.com", name: "Dr. Rowan Vale", label: "Provider" },
  "careflow-admin": { email: "clinic.admin@example.com", name: "Morgan Admin", label: "Clinic administrator" },
} as const;

export type DemoPersona = keyof typeof DEMO_PERSONAS;

export function isDemoPersona(value: unknown): value is DemoPersona {
  return typeof value === "string" && Object.hasOwn(DEMO_PERSONAS, value);
}
