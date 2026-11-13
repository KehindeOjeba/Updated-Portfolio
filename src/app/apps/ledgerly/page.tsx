import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getReport, listAccountsWithBalances } from "@/features/ledgerly/service";
import { monthLabel, monthParam, parseMonthParam, shiftMonth } from "@/features/ledgerly/month";
import { formatMoney } from "@/lib/money";
import { Card, CardHeader, EmptyState, PageHeader, ProgressBar, Stat } from "@/components/ui/primitives";
import { BarsChart, DonutChart } from "@/components/charts/charts";
import { getProject } from "@/config/projects";
import { buttonClass } from "@/components/ui/button-class";

export default async function LedgerlyOverview({ searchParams }: PageProps<"/apps/ledgerly">) {
  const user = await requireUser("/apps/ledgerly");
  const month = parseMonthParam((await searchParams).month);
  const [report, accounts] = await Promise.all([getReport(user.id, month, 6), listAccountsWithBalances(user.id)]);
  const accent = getProject("ledgerly")!.accent;
  const fmt = (c: number) => formatMoney(c, report.currency);
  const netWorth = accounts.filter((a) => !a.archived).reduce((s, a) => s + a.balanceCents, 0);

  const nav = (
    <nav aria-label="Month" className="flex items-center gap-2">
      <Link href={`?month=${monthParam(shiftMonth(month, -1))}`} className={buttonClass("ghost", "sm")} aria-label="Previous month">
        ←
      </Link>
      <span className="min-w-36 text-center text-sm">{monthLabel(month)}</span>
      <Link href={`?month=${monthParam(shiftMonth(month, 1))}`} className={buttonClass("ghost", "sm")} aria-label="Next month">
        →
      </Link>
    </nav>
  );

  if (accounts.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Overview" title="Welcome to Ledgerly" />
        <EmptyState title="Add your first account" body="Ledgerly tracks balances per account. Create a checking, savings or credit account to start recording transactions." action={{ href: "/apps/ledgerly/accounts", label: "Create an account" }} />
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Overview" title={monthLabel(month)} description="Cash flow, spending and budgets for the selected month." actions={nav} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Income" value={fmt(report.summary.incomeCents)} tone="good" />
        <Stat label="Expenses" value={fmt(report.summary.expenseCents)} hint={report.previousSummary.expenseCents ? `${fmt(report.previousSummary.expenseCents)} last month` : undefined} />
        <Stat label="Net cash flow" value={fmt(report.summary.netCents)} tone={report.summary.netCents >= 0 ? "good" : "bad"} hint={`Savings rate ${report.summary.savingsRate}%`} />
        <Stat label="Net worth" value={fmt(netWorth)} hint={`${accounts.filter((a) => !a.archived).length} active accounts`} tone="accent" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Cash flow" description="Income vs expenses, last 6 months" />
          <div className="p-4">
            <BarsChart
              ariaLabel={`Monthly income and expenses. ${report.cashflow.map((m) => `${m.month}: income ${fmt(m.incomeCents)}, expenses ${fmt(m.expenseCents)}`).join("; ")}`}
              data={report.cashflow.map((m) => ({ month: m.month, income: m.incomeCents / 100, expenses: m.expenseCents / 100 }))}
              xKey="month"
              valueFormat="currency"
              series={[
                { key: "income", label: "Income", color: accent },
                { key: "expenses", label: "Expenses", color: "#ff7a5c" },
              ]}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Insights" description="Derived from your transactions" />
          <ul className="space-y-4 p-5">
            {report.insights.map((i, n) => (
              <li key={n} className="flex gap-3">
                <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${i.tone === "positive" ? "bg-ok" : i.tone === "warning" ? "bg-warn" : "bg-mute"}`} />
                <div>
                  <p className="text-sm font-medium">{i.title}</p>
                  <p className="text-xs text-mute">{i.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Spending by category" />
          {report.byCategory.length ? (
            <div className="p-5">
              <DonutChart ariaLabel="Spending by category" valueFormat="currency" data={report.byCategory.map((c) => ({ name: c.name, value: c.cents / 100, color: c.color }))} />
              <ul className="mt-4 space-y-2 text-sm">
                {report.byCategory.slice(0, 6).map((c) => (
                  <li key={c.name} className="flex justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="size-2 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </span>
                    <span className="tabular-nums text-paper-2">{fmt(c.cents)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="p-5 text-sm text-mute">No expenses this month.</p>
          )}
        </Card>
        <Card>
          <CardHeader title="Budgets" action={<Link href={`/apps/ledgerly/budgets?month=${monthParam(month)}`} className="text-xs text-mute underline underline-offset-4 hover:text-paper">Manage</Link>} />
          {report.budgets.length ? (
            <ul className="space-y-4 p-5">
              {report.budgets.map((b) => (
                <li key={b.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{b.name}</span>
                    <span className={`tabular-nums ${b.status === "over" ? "text-bad" : "text-mute"}`}>
                      {fmt(b.spentCents)} / {fmt(b.budgetCents)}
                    </span>
                  </div>
                  <ProgressBar value={b.percent} label={`${b.name} budget used`} tone={b.status === "over" ? "bad" : b.status === "near" ? "warn" : "good"} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-mute">No budgets for this month yet.</p>
          )}
        </Card>
        <Card>
          <CardHeader title="Accounts" action={<Link href="/apps/ledgerly/accounts" className="text-xs text-mute underline underline-offset-4 hover:text-paper">Manage</Link>} />
          <ul className="divide-y divide-line">
            {accounts
              .filter((a) => !a.archived)
              .map((a) => (
                <li key={a.id} className="flex justify-between gap-3 px-5 py-3 text-sm">
                  <span>
                    {a.name}
                    <span className="block text-xs text-mute">{a.type.toLowerCase()}</span>
                  </span>
                  <span className={`tabular-nums ${a.balanceCents < 0 ? "text-bad" : ""}`}>{fmt(a.balanceCents)}</span>
                </li>
              ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
