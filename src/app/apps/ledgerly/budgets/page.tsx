import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getBudgets, listCategories } from "@/features/ledgerly/service";
import { deleteBudgetAction } from "@/features/ledgerly/actions";
import { BudgetForm } from "@/features/ledgerly/components/forms";
import { monthLabel, monthParam, parseMonthParam, shiftMonth } from "@/features/ledgerly/month";
import { formatMoney } from "@/lib/money";
import { Badge, Card, CardHeader, PageHeader, ProgressBar, EmptyState } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button-class";

export default async function BudgetsPage({ searchParams }: PageProps<"/apps/ledgerly/budgets">) {
  const user = await requireUser("/apps/ledgerly/budgets");
  const month = parseMonthParam((await searchParams).month);
  const [budgets, categories] = await Promise.all([getBudgets(user.id, month), listCategories(user.id)]);
  const expenseCats = categories.filter((c) => c.flow === "EXPENSE");
  const totalBudget = budgets.reduce((s, b) => s + b.budgetCents, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spentCents, 0);

  return (
    <>
      <PageHeader
        eyebrow="Budgets"
        title={monthLabel(month)}
        description={budgets.length ? `${formatMoney(totalSpent)} spent of ${formatMoney(totalBudget)} budgeted across ${budgets.length} categories.` : "Set monthly spending limits per category."}
        actions={
          <nav aria-label="Month" className="flex items-center gap-2">
            <Link href={`?month=${monthParam(shiftMonth(month, -1))}`} className={buttonClass("ghost", "sm")} aria-label="Previous month">←</Link>
            <Link href={`?month=${monthParam(shiftMonth(month, 1))}`} className={buttonClass("ghost", "sm")} aria-label="Next month">→</Link>
          </nav>
        }
      />
      <Card className="mb-6">
        <CardHeader title="Set a budget" description="Saving an existing category updates its limit for this month." />
        <div className="p-5">
          <BudgetForm categories={expenseCats} month={monthParam(month)} />
        </div>
      </Card>
      {budgets.length === 0 ? (
        <EmptyState title="No budgets this month" body="Add a limit above. Spending is matched against budgets automatically." />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {budgets.map((b) => (
              <li key={b.id} className="px-5 py-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 font-medium">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: b.color }} />
                    {b.name}
                    <Badge tone={b.status === "over" ? "bad" : b.status === "near" ? "warn" : "good"}>{b.status === "over" ? "Over budget" : b.status === "near" ? "Near limit" : "On track"}</Badge>
                  </p>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="tabular-nums text-paper-2">
                      {formatMoney(b.spentCents)} / {formatMoney(b.budgetCents)} · {b.remainingCents >= 0 ? `${formatMoney(b.remainingCents)} left` : `${formatMoney(-b.remainingCents)} over`}
                    </span>
                    <form action={deleteBudgetAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <SubmitButton variant="ghost" pendingLabel="…" className="!px-2 !py-1 text-xs" aria-label={`Remove ${b.name} budget`}>
                        Remove
                      </SubmitButton>
                    </form>
                  </div>
                </div>
                <ProgressBar value={b.percent} label={`${b.name}: ${b.percent}% of budget used`} tone={b.status === "over" ? "bad" : b.status === "near" ? "warn" : "good"} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
