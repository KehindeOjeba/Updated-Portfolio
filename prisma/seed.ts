/**
 * Idempotent demo seed. Safe to re-run: demo users (isDemo = true) are deleted and recreated with fresh, deterministic data.
 * Real user accounts are never touched.
 *
 *   npm run db:seed
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { DEMO_PASSWORD, DEMO_PERSONAS } from "../src/lib/auth/demo";
import { generateSlots, addDaysIso, zonedDateParts, CLINIC_TIMEZONE } from "../src/features/careflow/domain";
import { centsToDecimalString } from "../src/lib/money";

try {
  process.loadEnvFile();
} catch {
  /* env provided externally */
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

/** Deterministic PRNG (mulberry32) so seeded data is reproducible. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261112);
const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
const between = (lo: number, hi: number) => Math.round(lo + rand() * (hi - lo));
const DAY = 86_400_000;

async function createDemoUsers() {
  await db.user.deleteMany({ where: { isDemo: true } });
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const users: Record<string, { id: string; name: string }> = {};
  for (const [key, p] of Object.entries(DEMO_PERSONAS)) {
    users[key] = await db.user.create({ data: { email: p.email, name: p.name, passwordHash, isDemo: true }, select: { id: true, name: true } });
  }
  // Extra fictional people for CareFlow.
  for (const [key, name] of [
    ["patient-2", "Jordan Fictional"],
    ["patient-3", "Alex Placeholder"],
    ["provider-2", "Dr. Imani Brooks"],
    ["provider-3", "Dr. Theo Marsh"],
  ] as const) {
    users[key] = await db.user.create({ data: { email: `${key}@example.com`, name, passwordHash, isDemo: true }, select: { id: true, name: true } });
  }
  return users;
}

async function seedLedgerly(userId: string) {
  await db.ledgerProfile.create({ data: { userId, currency: "USD" } });
  const cats = [
    ["Salary", "INCOME", "#7ccaa6"], ["Freelance", "INCOME", "#a6dcc4"], ["Interest", "INCOME", "#cbeadb"],
    ["Housing", "EXPENSE", "#e9b44c"], ["Groceries", "EXPENSE", "#ff7a5c"], ["Dining", "EXPENSE", "#f0b8c8"], ["Transport", "EXPENSE", "#8fb4ff"],
    ["Utilities", "EXPENSE", "#c9b8ff"], ["Health", "EXPENSE", "#9ee0e6"], ["Entertainment", "EXPENSE", "#ffd38a"], ["Shopping", "EXPENSE", "#ffa98f"],
  ] as const;
  await db.ledgerCategory.createMany({ data: cats.map(([name, flow, color]) => ({ userId, name, flow, color })) });
  const c = new Map((await db.ledgerCategory.findMany({ where: { userId } })).map((x) => [x.name, x.id]));
  const checking = await db.ledgerAccount.create({ data: { userId, name: "Everyday Checking", type: "CHECKING", openingBalance: "2450.00" } });
  const savings = await db.ledgerAccount.create({ data: { userId, name: "Rainy Day Savings", type: "SAVINGS", openingBalance: "8000.00" } });
  const credit = await db.ledgerAccount.create({ data: { userId, name: "Travel Credit Card", type: "CREDIT", openingBalance: "0.00" } });

  const now = new Date();
  const rows: { accountId: string; categoryId: string; flow: "INCOME" | "EXPENSE"; cents: number; date: Date; description: string; merchant: string | null }[] = [];
  for (let m = 5; m >= 0; m--) {
    const y = now.getUTCFullYear();
    const mo = now.getUTCMonth() - m;
    const lastDay = m === 0 ? now.getUTCDate() : new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    const day = (d: number) => new Date(Date.UTC(y, mo, Math.min(d, lastDay)));
    const add = (accountId: string, cat: string, flow: "INCOME" | "EXPENSE", cents: number, d: number, description: string, merchant: string | null = null) => {
      if (d <= lastDay) rows.push({ accountId, categoryId: c.get(cat)!, flow, cents, date: day(d), description, merchant });
    };
    add(checking.id, "Salary", "INCOME", 520000, 1, "Monthly salary", "Fictional Employer Ltd");
    if (m % 2 === 0) add(checking.id, "Freelance", "INCOME", between(40000, 120000), 18, "Freelance invoice", "Studio Example");
    add(savings.id, "Interest", "INCOME", between(1800, 2600), 28, "Savings interest");
    add(checking.id, "Housing", "EXPENSE", 165000, 2, "Rent", "Maple Court Lettings");
    add(checking.id, "Utilities", "EXPENSE", between(9000, 14500), 6, "Electricity & gas", "Example Energy");
    add(checking.id, "Utilities", "EXPENSE", 4500, 9, "Broadband", "Fibre Example");
    for (let w = 0; w < 4; w++) add(checking.id, "Groceries", "EXPENSE", between(6000, 11500 + (m === 0 ? 3500 : 0)), 4 + w * 7, "Weekly groceries", pick(["Green Grocer Co", "Market Fresh", "Corner Store Example"]));
    for (let k = 0; k < between(3, 6); k++) add(credit.id, "Dining", "EXPENSE", between(1800, 6500), between(3, 27), "Dinner out", pick(["Bistro Example", "Noodle Bar", "Café Placeholder"]));
    for (let k = 0; k < 4; k++) add(checking.id, "Transport", "EXPENSE", between(1500, 4200), 5 + k * 6, "Transit card top-up", "City Transit");
    add(credit.id, "Entertainment", "EXPENSE", 1599, 12, "Streaming subscription", "StreamBox");
    if (rand() > 0.4) add(credit.id, "Shopping", "EXPENSE", between(3000, 18000), between(10, 25), "Online order", "Shop Example");
    if (rand() > 0.6) add(checking.id, "Health", "EXPENSE", between(2500, 9000), between(8, 22), "Pharmacy", "Wellness Pharmacy");
  }
  await db.ledgerTransaction.createMany({
    data: rows.map((r) => ({ userId, accountId: r.accountId, categoryId: r.categoryId, flow: r.flow, amount: centsToDecimalString(r.cents), occurredOn: r.date, description: r.description, merchant: r.merchant })),
  });
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  for (const [name, cents] of [["Groceries", 40000], ["Dining", 15000], ["Transport", 15000], ["Entertainment", 5000], ["Shopping", 10000]] as const) {
    await db.ledgerBudget.create({ data: { userId, categoryId: c.get(name)!, month, amount: centsToDecimalString(cents) } });
  }
}

async function seedCareFlow(users: Record<string, { id: string; name: string }>) {
  const weekdays = (start: number, end: number, days = [1, 2, 3, 4, 5]) => days.map((weekday) => ({ weekday, startMinute: start * 60, endMinute: end * 60 }));
  const providersSpec = [
    { key: "careflow-provider", specialty: "General Practice", bio: "Fictional general practitioner focused on preventive care.", windows: [...weekdays(9, 12), ...weekdays(13, 17, [1, 3, 5])] },
    { key: "provider-2", specialty: "Physiotherapy", bio: "Fictional physiotherapist specialising in sports injuries.", windows: weekdays(8, 14, [1, 2, 4]) },
    { key: "provider-3", specialty: "Dermatology", bio: "Fictional dermatologist with weekly clinic sessions.", windows: weekdays(10, 16, [2, 3, 5]) },
  ];
  const providers = [];
  for (const p of providersSpec) {
    const member = await db.careMember.create({ data: { userId: users[p.key]!.id, role: "PROVIDER" } });
    providers.push(
      await db.careProvider.create({ data: { memberId: member.id, displayName: users[p.key]!.name, specialty: p.specialty, bio: p.bio, slotMinutes: 30, availability: { create: p.windows } }, include: { availability: true } }),
    );
  }
  const patients = [];
  for (const key of ["careflow-patient", "patient-2", "patient-3"]) {
    const member = await db.careMember.create({ data: { userId: users[key]!.id, role: "PATIENT" } });
    patients.push(await db.carePatient.create({ data: { memberId: member.id, displayName: users[key]!.name } }));
  }
  await db.careMember.create({ data: { userId: users["careflow-admin"]!.id, role: "ADMIN" } });

  const reasons = ["Annual check-up", "Follow-up visit", "Persistent cough", "Knee pain after running", "Skin rash review", "Medication review", "Lower back pain"];
  const today = zonedDateParts(new Date(), CLINIC_TIMEZONE).isoDate;
  const taken = new Map<string, { start: Date; end: Date }[]>();
  const patientTaken = new Map<string, number[]>();
  let created = 0;
  for (let offset = -21; offset <= 14; offset++) {
    const iso = addDaysIso(today, offset);
    for (const provider of providers) {
      const slots = generateSlots({ isoDate: iso, windows: provider.availability, slotMinutes: 30, timeOff: [], booked: taken.get(provider.id) ?? [], now: new Date(0), timeZone: CLINIC_TIMEZONE });
      for (const start of slots) {
        if (rand() > (offset < 0 ? 0.18 : 0.12)) continue;
        const patient = pick(patients);
        const pt = patientTaken.get(patient.id) ?? [];
        if (pt.includes(start.getTime())) continue;
        const end = new Date(start.getTime() + 30 * 60_000);
        const past = start.getTime() < Date.now();
        const status = past ? (rand() < 0.1 ? "NO_SHOW" : rand() < 0.12 ? "CANCELLED" : "COMPLETED") : rand() < 0.08 ? "CANCELLED" : "BOOKED";
        await db.careAppointment.create({
          data: { patientId: patient.id, providerId: provider.id, startsAt: start, endsAt: end, status, reason: pick(reasons), ...(status === "CANCELLED" ? { cancelReason: "Schedule conflict", cancelledAt: new Date(start.getTime() - 2 * DAY), cancelledByRole: "PATIENT" } : {}) },
        });
        if (status === "BOOKED") {
          taken.set(provider.id, [...(taken.get(provider.id) ?? []), { start, end }]);
          patientTaken.set(patient.id, [...pt, start.getTime()]);
        }
        created++;
      }
    }
  }
  const demoPatientMember = await db.careMember.findUniqueOrThrow({ where: { userId: users["careflow-patient"]!.id } });
  await db.careNotification.create({ data: { memberId: demoPatientMember.id, title: "Welcome to CareFlow", body: "This is a demonstration clinic. All providers, patients and appointments are fictional." } });
  return created;
}

async function main() {
  console.log("Creating demo users…");
  const users = await createDemoUsers();
  await seedLedgerly(users.ledgerly!.id);
  const appts = await seedCareFlow(users);
  console.log(`Done. ${Object.keys(users).length} demo users, ${appts} appointments. Demo password: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
