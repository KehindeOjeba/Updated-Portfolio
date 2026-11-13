import { requireUser } from "@/lib/auth/session";
import { getReport } from "@/features/ledgerly/service";
import { parseMonthParam } from "@/features/ledgerly/month";
import { formatMoney, percent } from "@/lib/money";
import { Card, CardHeader, PageHeader, Stat } from "@/components/ui/primitives";
import { TrendChart } from "@/components/charts/charts";
import { getProject } from "@/config/projects";

export default async function ReportsPage({ searchParams }: PageProps<"/apps/ledgerly/reports">) {
  const user = await requireUser("/apps/ledgerly/reports");
  const month = parseMonthParam((await searchParams).month);
  const report = await getReport(user.id, month, 12);
  const accent = getProject("ledgerly")!.accent;
  const fmt = (c: number) => formatMoney(c, report.currency);
  const totals = report.cashflow.reduce((a, m) => ({ income: a.income + m.incomeCents, expense: a.expense + m.expenseCents }), { income: 0, expense: 0 });
  const active = report.cashflow.filter((m) => m.incomeCents || m.expenseCents);
  const avgSpend = active.length ? Math.round(totals.expense / active.length) : 0;
  const cumulative = report.cashflow.reduce<{ month: string; net: number; cents: number }[]>((acc, m) => {
    const cents = (acc.at(-1)?.cents ?? 0) + m.netCents;
    return [...acc, { month: m.month, net: cents / 100, cents }];
  }, []);

  return (
    <>
      <PageHeader eyebrow="Financial reports" title="Twelve-month view" description="Rolling 12 months ending this month. All totals are exact to the cent." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total income" value={fmt(totals.income)} tone="good" />
        <Stat label="Total expenses" value={fmt(totals.expense)} />
        <Stat label="Net saved" value={fmt(totals.income - totals.expense)} tone={totals.income >= totals.expense ? "good" : "bad"} hint={`${percent(totals.income - totals.expense, totals.income)}% savings rate`} />
        <Stat label="Avg monthly spend" value={fmt(avgSpend)} hint={`over ${active.length} active months`} />
      </div>
      <Card className="mt-6">
        <CardHeader title="Cumulative net cash flow" description="Running total of income minus expenses." />
        <div className="p-4">
          <TrendChart ariaLabel={`Cumulative net cash flow, ending at ${fmt(Math.round((cumulative.at(-1)?.net ?? 0) * 100))}`} data={cumulative} xKey="month" series={[{ key: "net", label: "Cumulative net", color: accent }]} valueFormat="currency" area />
        </div>
      </Card>
      <Card className="mt-6">
        <CardHeader title="Monthly statement" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="label-mono text-left">
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-3 font-normal">Month</th>
                <th scope="col" className="px-5 py-3 text-right font-normal">Income</th>
                <th scope="col" className="px-5 py-3 text-right font-normal">Expenses</th>
                <th scope="col" className="px-5 py-3 text-right font-normal">Net</th>
                <th scope="col" className="px-5 py-3 text-right font-normal">Savings rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {[...report.cashflow].reverse().map((m) => (
                <tr key={m.month}>
                  <th scope="row" className="px-5 py-3 text-left font-normal">{m.month}</th>
                  <td className="px-5 py-3 text-right">{fmt(m.incomeCents)}</td>
                  <td className="px-5 py-3 text-right">{fmt(m.expenseCents)}</td>
                  <td className={`px-5 py-3 text-right ${m.netCents < 0 ? "text-bad" : "text-ok"}`}>{fmt(m.netCents)}</td>
                  <td className="px-5 py-3 text-right text-mute">{m.incomeCents ? `${percent(m.netCents, m.incomeCents)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="mt-6">
        <CardHeader title="This month by category" />
        <ul className="divide-y divide-line">
          {report.byCategory.map((c) => (
            <li key={c.name} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
              <span className="flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-full" style={{ background: c.color }} />
                {c.name}
              </span>
              <span className="flex gap-6 tabular-nums">
                <span className="text-mute">{percent(c.cents, report.summary.expenseCents)}%</span>
                <span>{fmt(c.cents)}</span>
              </span>
            </li>
          ))}
          {report.byCategory.length === 0 ? <li className="p-5 text-sm text-mute">No expenses recorded this month.</li> : null}
        </ul>
      </Card>
    </>
  );
}
