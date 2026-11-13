import { percent, type Cents } from "@/lib/money";

export type Flow = "INCOME" | "EXPENSE";

export type LedgerTxn = {
  id?: string;
  accountId: string;
  categoryId: string | null;
  flow: Flow;
  amountCents: Cents;
  occurredOn: Date;
};

/** Signed effect of a transaction on its account balance. */
export function signedCents(txn: Pick<LedgerTxn, "flow" | "amountCents">): Cents {
  return txn.flow === "INCOME" ? txn.amountCents : -txn.amountCents;
}

export function accountBalance(openingCents: Cents, txns: Pick<LedgerTxn, "flow" | "amountCents">[]): Cents {
  return txns.reduce((acc, t) => acc + signedCents(t), openingCents);
}

export type PeriodSummary = { incomeCents: Cents; expenseCents: Cents; netCents: Cents; savingsRate: number };

export function summarize(txns: Pick<LedgerTxn, "flow" | "amountCents">[]): PeriodSummary {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const t of txns) {
    if (t.flow === "INCOME") incomeCents += t.amountCents;
    else expenseCents += t.amountCents;
  }
  const netCents = incomeCents - expenseCents;
  return { incomeCents, expenseCents, netCents, savingsRate: incomeCents > 0 ? percent(netCents, incomeCents) : 0 };
}

/** "2026-03" key in UTC. Dates from @db.Date columns arrive as UTC midnight. */
export function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

export function addMonths(d: Date, n: number): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
}

/** Last `months` months ending with the month containing `end`, oldest first, zero-filled. */
export function cashflowByMonth(txns: LedgerTxn[], end: Date, months: number) {
  const buckets = new Map<string, { month: string; incomeCents: Cents; expenseCents: Cents; netCents: Cents }>();
  const first = addMonths(monthStart(end), -(months - 1));
  for (let i = 0; i < months; i++) {
    const key = monthKey(addMonths(first, i));
    buckets.set(key, { month: key, incomeCents: 0, expenseCents: 0, netCents: 0 });
  }
  for (const t of txns) {
    const b = buckets.get(monthKey(t.occurredOn));
    if (!b) continue;
    if (t.flow === "INCOME") b.incomeCents += t.amountCents;
    else b.expenseCents += t.amountCents;
    b.netCents = b.incomeCents - b.expenseCents;
  }
  return [...buckets.values()];
}

export function spendingByCategory(txns: LedgerTxn[]): Map<string | null, Cents> {
  const out = new Map<string | null, Cents>();
  for (const t of txns) {
    if (t.flow !== "EXPENSE") continue;
    out.set(t.categoryId, (out.get(t.categoryId) ?? 0) + t.amountCents);
  }
  return out;
}

export type BudgetStatus = "under" | "near" | "over";

export function budgetProgress(budgetCents: Cents, spentCents: Cents) {
  const ratio = budgetCents > 0 ? spentCents / budgetCents : 0;
  const status: BudgetStatus = ratio > 1 ? "over" : ratio >= 0.85 ? "near" : "under";
  return { budgetCents, spentCents, remainingCents: budgetCents - spentCents, percent: Math.round(ratio * 100), status };
}

export type Insight = { tone: "positive" | "warning" | "neutral"; title: string; detail: string };

/**
 * Deterministic, explainable insights: every statement is a comparison that the
 * user can reproduce from the transaction list.
 */
export function buildInsights(input: {
  current: PeriodSummary;
  previous: PeriodSummary;
  currentByCategory: Map<string | null, Cents>;
  previousByCategory: Map<string | null, Cents>;
  categoryNames: Map<string, string>;
  overBudget: { name: string; overCents: Cents }[];
  format: (c: Cents) => string;
}): Insight[] {
  const { current, previous, format } = input;
  const insights: Insight[] = [];

  if (previous.expenseCents > 0) {
    const change = percent(current.expenseCents - previous.expenseCents, previous.expenseCents);
    if (Math.abs(change) >= 5) {
      insights.push({
        tone: change > 0 ? "warning" : "positive",
        title: `Spending ${change > 0 ? "up" : "down"} ${Math.abs(change)}% vs last month`,
        detail: `${format(current.expenseCents)} this month compared with ${format(previous.expenseCents)} last month.`,
      });
    }
  }

  let biggestJump: { name: string; delta: Cents; prev: Cents; curr: Cents } | null = null;
  for (const [cat, curr] of input.currentByCategory) {
    const prev = input.previousByCategory.get(cat) ?? 0;
    const delta = curr - prev;
    if (delta > 0 && (!biggestJump || delta > biggestJump.delta)) {
      biggestJump = { name: cat ? (input.categoryNames.get(cat) ?? "Uncategorised") : "Uncategorised", delta, prev, curr };
    }
  }
  if (biggestJump && biggestJump.delta >= 1000) {
    insights.push({
      tone: "neutral",
      title: `${biggestJump.name} grew the most`,
      detail: `${format(biggestJump.curr)} this month, ${format(biggestJump.delta)} more than last month (${format(biggestJump.prev)}).`,
    });
  }

  for (const ob of input.overBudget.slice(0, 2)) {
    insights.push({ tone: "warning", title: `${ob.name} is over budget`, detail: `Over by ${format(ob.overCents)} this month.` });
  }

  if (current.incomeCents > 0) {
    insights.push(
      current.savingsRate >= 20
        ? { tone: "positive", title: `Saving ${current.savingsRate}% of income`, detail: "At or above the common 20% guideline." }
        : current.netCents < 0
          ? { tone: "warning", title: "Spending exceeds income this month", detail: `Net cash flow is ${format(current.netCents)}.` }
          : { tone: "neutral", title: `Saving ${current.savingsRate}% of income`, detail: "Below the common 20% guideline — review your largest categories." },
    );
  }

  if (insights.length === 0) {
    insights.push({ tone: "neutral", title: "Not enough history yet", detail: "Insights appear once you have two months of transactions." });
  }
  return insights;
}
