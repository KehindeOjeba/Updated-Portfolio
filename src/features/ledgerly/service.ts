import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { getOrCreate } from "@/lib/db-utils";
import { AppError } from "@/lib/errors";
import { toCsv } from "@/lib/csv";
import { centsToDecimalString, decimalToCents, formatMoney, parseAmountToCents, type Cents } from "@/lib/money";
import { Prisma } from "@/generated/prisma/client";
import { addMonths, budgetProgress, buildInsights, cashflowByMonth, monthStart, spendingByCategory, summarize, type LedgerTxn } from "./domain";
import { CSV_HEADER, parseTransactionsCsv } from "./csv-import";

const DEFAULT_CATEGORIES: { name: string; flow: "INCOME" | "EXPENSE"; color: string }[] = [
  { name: "Salary", flow: "INCOME", color: "#7ccaa6" },
  { name: "Freelance", flow: "INCOME", color: "#a6dcc4" },
  { name: "Interest", flow: "INCOME", color: "#cbeadb" },
  { name: "Housing", flow: "EXPENSE", color: "#e9b44c" },
  { name: "Groceries", flow: "EXPENSE", color: "#ff7a5c" },
  { name: "Dining", flow: "EXPENSE", color: "#f0b8c8" },
  { name: "Transport", flow: "EXPENSE", color: "#8fb4ff" },
  { name: "Utilities", flow: "EXPENSE", color: "#c9b8ff" },
  { name: "Health", flow: "EXPENSE", color: "#9ee0e6" },
  { name: "Entertainment", flow: "EXPENSE", color: "#ffd38a" },
  { name: "Shopping", flow: "EXPENSE", color: "#ffa98f" },
];

/**
 * First-visit workspace provisioning: profile + default categories in one transaction.
 * Cached per request (layout and page render in parallel) and race-safe across requests:
 * a concurrent creator makes our insert fail on the unique userId, so we re-read instead.
 */
export const ensureWorkspace = cache(async (userId: string) =>
  getOrCreate(
    () => db.ledgerProfile.findUnique({ where: { userId } }),
    () =>
      db.$transaction(async (tx) => {
        const profile = await tx.ledgerProfile.create({ data: { userId } });
        await tx.ledgerCategory.createMany({ data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })), skipDuplicates: true });
        return profile;
      }),
  ),
);

const money = (label: string) =>
  z.string().transform((v, ctx) => {
    const cents = parseAmountToCents(v);
    if (cents === null || cents === 0) {
      ctx.addIssue({ code: "custom", message: `${label} must be a positive amount with at most 2 decimals` });
      return z.NEVER;
    }
    return cents;
  });

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
  .transform((s) => new Date(`${s}T00:00:00Z`))
  .refine((d) => !Number.isNaN(d.getTime()), "Use a valid date");

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  type: z.enum(["CHECKING", "SAVINGS", "CREDIT", "CASH", "INVESTMENT"]),
  openingBalance: z.string().transform((v, ctx) => {
    const s = v.trim() || "0";
    const negative = s.startsWith("-");
    const cents = parseAmountToCents(negative ? s.slice(1) : s);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Opening balance must be a number with at most 2 decimals" });
      return z.NEVER;
    }
    return negative ? -cents : cents;
  }),
});

export const transactionSchema = z.object({
  accountId: z.string().min(1, "Choose an account"),
  categoryId: z.string().optional().transform((v) => v || null),
  flow: z.enum(["INCOME", "EXPENSE"]),
  amount: money("Amount"),
  occurredOn: isoDate,
  description: z.string().trim().min(1, "Description is required").max(200),
  merchant: z.string().trim().max(80).optional().transform((v) => v || null),
});

export const budgetSchema = z.object({
  categoryId: z.string().min(1, "Choose a category"),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Choose a month").transform((m) => new Date(`${m}-01T00:00:00Z`)),
  amount: money("Budget"),
});

export const filterSchema = z.object({
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  flow: z.enum(["INCOME", "EXPENSE"]).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type TxnFilter = z.infer<typeof filterSchema>;

export function parseFilter(params: Record<string, string | string[] | undefined>): TxnFilter {
  const flat = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v || undefined]));
  const parsed = filterSchema.safeParse(flat);
  return parsed.success ? parsed.data : { page: 1 };
}

function whereFromFilter(userId: string, f: TxnFilter): Prisma.LedgerTransactionWhereInput {
  return {
    userId,
    ...(f.accountId ? { accountId: f.accountId } : {}),
    ...(f.categoryId ? { categoryId: f.categoryId === "none" ? null : f.categoryId } : {}),
    ...(f.flow ? { flow: f.flow } : {}),
    ...(f.from || f.to
      ? { occurredOn: { ...(f.from ? { gte: new Date(`${f.from}T00:00:00Z`) } : {}), ...(f.to ? { lte: new Date(`${f.to}T00:00:00Z`) } : {}) } }
      : {}),
    ...(f.q ? { OR: [{ description: { contains: f.q, mode: "insensitive" } }, { merchant: { contains: f.q, mode: "insensitive" } }] } : {}),
  };
}

async function assertOwnership(userId: string, accountId: string, categoryId: string | null) {
  const [account, category] = await Promise.all([
    db.ledgerAccount.findFirst({ where: { id: accountId, userId }, select: { id: true, archived: true } }),
    categoryId ? db.ledgerCategory.findFirst({ where: { id: categoryId, userId }, select: { id: true, flow: true } }) : null,
  ]);
  if (!account) throw new AppError("Account not found", "NOT_FOUND");
  if (account.archived) throw new AppError("This account is archived");
  if (categoryId && !category) throw new AppError("Category not found", "NOT_FOUND");
  return category;
}

export async function listCategories(userId: string) {
  return db.ledgerCategory.findMany({ where: { userId }, orderBy: [{ flow: "asc" }, { name: "asc" }] });
}

export async function listAccountsWithBalances(userId: string) {
  const [accounts, sums] = await Promise.all([
    db.ledgerAccount.findMany({ where: { userId }, orderBy: [{ archived: "asc" }, { createdAt: "asc" }] }),
    db.ledgerTransaction.groupBy({ by: ["accountId", "flow"], where: { userId }, _sum: { amount: true }, _count: true }),
  ]);
  return accounts.map((a) => {
    let balance = decimalToCents(a.openingBalance);
    let count = 0;
    for (const s of sums.filter((s) => s.accountId === a.id)) {
      const cents = decimalToCents(s._sum.amount ?? "0");
      balance += s.flow === "INCOME" ? cents : -cents;
      count += s._count;
    }
    return { id: a.id, name: a.name, type: a.type, archived: a.archived, openingCents: decimalToCents(a.openingBalance), balanceCents: balance, transactionCount: count };
  });
}

export async function createAccount(userId: string, raw: unknown) {
  const input = accountSchema.parse(raw);
  try {
    return await db.ledgerAccount.create({
      data: { userId, name: input.name, type: input.type, openingBalance: centsToDecimalString(input.openingBalance) },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new AppError("An account with this name already exists.", "CONFLICT");
    throw e;
  }
}

export async function setAccountArchived(userId: string, accountId: string, archived: boolean) {
  const r = await db.ledgerAccount.updateMany({ where: { id: accountId, userId }, data: { archived } });
  if (r.count === 0) throw new AppError("Account not found", "NOT_FOUND");
}

export async function createTransaction(userId: string, raw: unknown) {
  const input = transactionSchema.parse(raw);
  const category = await assertOwnership(userId, input.accountId, input.categoryId);
  if (category && category.flow !== input.flow) throw new AppError("Category type does not match income/expense");
  return db.ledgerTransaction.create({
    data: {
      userId,
      accountId: input.accountId,
      categoryId: input.categoryId,
      flow: input.flow,
      amount: centsToDecimalString(input.amount),
      occurredOn: input.occurredOn,
      description: input.description,
      merchant: input.merchant,
    },
  });
}

export async function deleteTransaction(userId: string, id: string) {
  const r = await db.ledgerTransaction.deleteMany({ where: { id, userId } });
  if (r.count === 0) throw new AppError("Transaction not found", "NOT_FOUND");
}

export const PAGE_SIZE = 25;

export async function listTransactions(userId: string, f: TxnFilter) {
  const where = whereFromFilter(userId, f);
  const [rows, total, sums] = await Promise.all([
    db.ledgerTransaction.findMany({
      where,
      orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
      skip: (f.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { account: { select: { name: true } }, category: { select: { name: true, color: true } } },
    }),
    db.ledgerTransaction.count({ where }),
    db.ledgerTransaction.groupBy({ by: ["flow"], where, _sum: { amount: true } }),
  ]);
  const totals = { incomeCents: 0, expenseCents: 0 };
  for (const s of sums) totals[s.flow === "INCOME" ? "incomeCents" : "expenseCents"] = decimalToCents(s._sum.amount ?? "0");
  return {
    rows: rows.map((r) => ({ ...r, amountCents: decimalToCents(r.amount), amount: undefined })),
    total,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    totals,
  };
}

function toDomain(rows: { accountId: string; categoryId: string | null; flow: "INCOME" | "EXPENSE"; amount: Prisma.Decimal; occurredOn: Date }[]): LedgerTxn[] {
  return rows.map((r) => ({ accountId: r.accountId, categoryId: r.categoryId, flow: r.flow, amountCents: decimalToCents(r.amount), occurredOn: r.occurredOn }));
}

export async function upsertBudget(userId: string, raw: unknown) {
  const input = budgetSchema.parse(raw);
  const category = await db.ledgerCategory.findFirst({ where: { id: input.categoryId, userId } });
  if (!category) throw new AppError("Category not found", "NOT_FOUND");
  if (category.flow !== "EXPENSE") throw new AppError("Budgets apply to expense categories");
  return db.ledgerBudget.upsert({
    where: { userId_categoryId_month: { userId, categoryId: input.categoryId, month: input.month } },
    create: { userId, categoryId: input.categoryId, month: input.month, amount: centsToDecimalString(input.amount) },
    update: { amount: centsToDecimalString(input.amount) },
  });
}

export async function deleteBudget(userId: string, id: string) {
  const r = await db.ledgerBudget.deleteMany({ where: { id, userId } });
  if (r.count === 0) throw new AppError("Budget not found", "NOT_FOUND");
}

export async function getBudgets(userId: string, month: Date) {
  const start = monthStart(month);
  const end = addMonths(start, 1);
  const [budgets, spend] = await Promise.all([
    db.ledgerBudget.findMany({ where: { userId, month: start }, include: { category: true }, orderBy: { category: { name: "asc" } } }),
    db.ledgerTransaction.groupBy({ by: ["categoryId"], where: { userId, flow: "EXPENSE", occurredOn: { gte: start, lt: end } }, _sum: { amount: true } }),
  ]);
  const spentBy = new Map(spend.map((s) => [s.categoryId, decimalToCents(s._sum.amount ?? "0")]));
  return budgets.map((b) => ({
    id: b.id,
    categoryId: b.categoryId,
    name: b.category.name,
    color: b.category.color,
    ...budgetProgress(decimalToCents(b.amount), spentBy.get(b.categoryId) ?? 0),
  }));
}

/** Everything the dashboard and reports need for a reference month. */
export async function getReport(userId: string, month: Date, months = 6) {
  const start = monthStart(month);
  // At least two months are needed so the previous-month comparison has data.
  const historyStart = addMonths(start, -(Math.max(months, 2) - 1));
  const end = addMonths(start, 1);
  const prevStart = addMonths(start, -1);

  const [rows, categories, budgets, profile] = await Promise.all([
    db.ledgerTransaction.findMany({
      where: { userId, occurredOn: { gte: historyStart, lt: end } },
      select: { accountId: true, categoryId: true, flow: true, amount: true, occurredOn: true },
    }),
    listCategories(userId),
    getBudgets(userId, start),
    db.ledgerProfile.findUnique({ where: { userId } }),
  ]);
  const currency = profile?.currency ?? "USD";
  const txns = toDomain(rows);
  const inMonth = (t: LedgerTxn, s: Date) => t.occurredOn >= s && t.occurredOn < addMonths(s, 1);
  const current = txns.filter((t) => inMonth(t, start));
  const previous = txns.filter((t) => inMonth(t, prevStart));
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const colors = new Map(categories.map((c) => [c.id, c.color]));
  const currentByCategory = spendingByCategory(current);

  const fmt = (c: Cents) => formatMoney(c, currency);
  const summary = summarize(current);
  return {
    currency,
    summary,
    previousSummary: summarize(previous),
    cashflow: cashflowByMonth(txns, start, months),
    byCategory: [...currentByCategory.entries()]
      .map(([id, cents]) => ({ id, name: id ? (names.get(id) ?? "Uncategorised") : "Uncategorised", color: id ? (colors.get(id) ?? "#888") : "#777", cents }))
      .sort((a, b) => b.cents - a.cents),
    budgets,
    insights: buildInsights({
      current: summary,
      previous: summarize(previous),
      currentByCategory,
      previousByCategory: spendingByCategory(previous),
      categoryNames: names,
      overBudget: budgets.filter((b) => b.status === "over").map((b) => ({ name: b.name, overCents: -b.remainingCents })),
      format: fmt,
    }),
  };
}

export async function exportCsv(userId: string, f: TxnFilter): Promise<string> {
  const rows = await db.ledgerTransaction.findMany({
    where: whereFromFilter(userId, f),
    orderBy: [{ occurredOn: "asc" }, { createdAt: "asc" }],
    take: 10_000,
    include: { account: { select: { name: true } }, category: { select: { name: true } } },
  });
  return toCsv(
    [...CSV_HEADER],
    rows.map((r) => {
      const cents = decimalToCents(r.amount);
      return [
        r.occurredOn.toISOString().slice(0, 10),
        r.description,
        centsToDecimalString(r.flow === "EXPENSE" ? -cents : cents),
        r.category?.name ?? "",
        r.account.name,
        r.merchant ?? "",
      ];
    }),
    [2],
  );
}

/**
 * All-or-nothing import. Rows are validated in memory first; if any row is
 * invalid nothing is written. Unknown categories are created; unknown accounts
 * are rejected (creating accounts implicitly would hide typos).
 */
export async function importCsv(userId: string, text: string, defaultAccountId: string) {
  const defaultAccount = await db.ledgerAccount.findFirst({ where: { id: defaultAccountId, userId, archived: false } });
  if (!defaultAccount) throw new AppError("Choose a default account for the import");
  const { rows, errors } = parseTransactionsCsv(text, defaultAccount.name);
  const accounts = await db.ledgerAccount.findMany({ where: { userId, archived: false } });
  const accountByName = new Map(accounts.map((a) => [a.name.toLowerCase(), a.id]));
  for (const r of rows) {
    if (!accountByName.has(r.account.toLowerCase())) errors.push({ line: r.line, message: `Unknown account “${r.account}”` });
  }
  if (errors.length) return { imported: 0, errors: errors.sort((a, b) => a.line - b.line).slice(0, 20) };
  if (rows.length === 0) return { imported: 0, errors: [{ line: 0, message: "No transactions found in the file." }] };

  const batch = randomUUID();
  const imported = await db.$transaction(async (tx) => {
    const existing = await tx.ledgerCategory.findMany({ where: { userId } });
    const key = (name: string, flow: string) => `${flow}:${name.toLowerCase()}`;
    const catByKey = new Map(existing.map((c) => [key(c.name, c.flow), c.id]));
    for (const r of rows) {
      if (r.category && !catByKey.has(key(r.category, r.flow))) {
        const created = await tx.ledgerCategory.create({ data: { userId, name: r.category.slice(0, 40), flow: r.flow, color: "#9a9488" } });
        catByKey.set(key(r.category, r.flow), created.id);
      }
    }
    const result = await tx.ledgerTransaction.createMany({
      data: rows.map((r) => ({
        userId,
        accountId: accountByName.get(r.account.toLowerCase())!,
        categoryId: r.category ? (catByKey.get(key(r.category, r.flow)) ?? null) : null,
        flow: r.flow,
        amount: centsToDecimalString(r.amountCents),
        occurredOn: r.occurredOn,
        description: r.description,
        merchant: r.merchant,
        importBatch: batch,
      })),
    });
    return result.count;
  });
  return { imported, errors: [] as { line: number; message: string }[] };
}
