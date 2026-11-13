import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listAccountsWithBalances, listCategories, listTransactions, parseFilter } from "@/features/ledgerly/service";
import { deleteTransactionAction } from "@/features/ledgerly/actions";
import { ImportForm, TransactionForm } from "@/features/ledgerly/components/forms";
import { formatMoney } from "@/lib/money";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button-class";

export default async function TransactionsPage({ searchParams }: PageProps<"/apps/ledgerly/transactions">) {
  const user = await requireUser("/apps/ledgerly/transactions");
  const params = await searchParams;
  const filter = parseFilter(params);
  const [accounts, categories, result] = await Promise.all([listAccountsWithBalances(user.id), listCategories(user.id), listTransactions(user.id, filter)]);
  const active = accounts.filter((a) => !a.archived);
  const qs = (overrides: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filter, ...overrides })) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) p.set(k, String(v));
    return p.toString();
  };
  const exportQs = qs({ page: undefined });
  const control = "rounded-md border border-line-strong bg-ink-2 px-3 py-2 text-sm";

  return (
    <>
      <PageHeader
        eyebrow="Transactions"
        title="Ledger"
        description={`${result.total} matching transactions · income ${formatMoney(result.totals.incomeCents)} · expenses ${formatMoney(result.totals.expenseCents)}`}
        actions={
          <a href={`/apps/ledgerly/transactions/export${exportQs ? `?${exportQs}` : ""}`} className={buttonClass("ghost")} download>
            Export CSV
          </a>
        }
      />

      {active.length ? (
        <Card className="mb-6">
          <CardHeader title="Add a transaction" />
          <div className="p-5">
            <TransactionForm accounts={active} categories={categories} today={new Date().toISOString().slice(0, 10)} />
          </div>
        </Card>
      ) : (
        <div className="mb-6">
          <EmptyState title="No accounts yet" body="Create an account before adding transactions." action={{ href: "/apps/ledgerly/accounts", label: "Create account" }} />
        </div>
      )}

      <Card>
        <form method="get" className="grid gap-3 border-b border-line p-4 md:grid-cols-7" aria-label="Filter transactions">
          <label className="sr-only" htmlFor="q">Search</label>
          <input id="q" name="q" defaultValue={filter.q} placeholder="Search description or merchant" className={`${control} md:col-span-2`} />
          <label className="sr-only" htmlFor="f-account">Account</label>
          <select id="f-account" name="accountId" defaultValue={filter.accountId ?? ""} className={control}>
            <option value="">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-category">Category</label>
          <select id="f-category" name="categoryId" defaultValue={filter.categoryId ?? ""} className={control}>
            <option value="">All categories</option>
            <option value="none">Uncategorised</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="f-flow">Type</label>
          <select id="f-flow" name="flow" defaultValue={filter.flow ?? ""} className={control}>
            <option value="">Income & expenses</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expenses</option>
          </select>
          <div className="flex gap-2 md:col-span-2">
            <label className="sr-only" htmlFor="f-from">From</label>
            <input id="f-from" type="date" name="from" defaultValue={filter.from} className={`${control} min-w-0 flex-1`} />
            <label className="sr-only" htmlFor="f-to">To</label>
            <input id="f-to" type="date" name="to" defaultValue={filter.to} className={`${control} min-w-0 flex-1`} />
          </div>
          <div className="flex gap-2 md:col-span-7">
            <button type="submit" className={buttonClass("primary", "sm")}>Apply filters</button>
            <Link href="/apps/ledgerly/transactions" className={buttonClass("ghost", "sm")}>Clear</Link>
          </div>
        </form>

        {result.rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-mute">No transactions match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Transactions</caption>
              <thead className="label-mono text-left">
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-3 font-normal">Date</th>
                  <th scope="col" className="px-4 py-3 font-normal">Description</th>
                  <th scope="col" className="px-4 py-3 font-normal">Category</th>
                  <th scope="col" className="px-4 py-3 font-normal">Account</th>
                  <th scope="col" className="px-4 py-3 text-right font-normal">Amount</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.rows.map((t) => (
                  <tr key={t.id} className="hover:bg-ink-3">
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-mute">{t.occurredOn.toISOString().slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      {t.description}
                      {t.merchant ? <span className="block text-xs text-mute">{t.merchant}</span> : null}
                    </td>
                    <td className="px-4 py-3">
                      {t.category ? (
                        <span className="flex items-center gap-2">
                          <span aria-hidden className="size-2 rounded-full" style={{ background: t.category.color }} />
                          {t.category.name}
                        </span>
                      ) : (
                        <span className="text-mute">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-mute">{t.account.name}</td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${t.flow === "INCOME" ? "text-ok" : ""}`}>
                      {formatMoney(t.flow === "INCOME" ? t.amountCents : -t.amountCents, "USD", { signed: true })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <form action={deleteTransactionAction}>
                        <input type="hidden" name="id" value={t.id} />
                        <SubmitButton variant="ghost" pendingLabel="…" className="!px-2 !py-1 text-xs" aria-label={`Delete ${t.description}`}>
                          Delete
                        </SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <nav aria-label="Pagination" className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
          <span className="text-mute">Page {filter.page} of {result.pages}</span>
          <div className="flex gap-2">
            {filter.page > 1 ? <Link href={`?${qs({ page: filter.page - 1 })}`} className={buttonClass("ghost", "sm")}>Previous</Link> : null}
            {filter.page < result.pages ? <Link href={`?${qs({ page: filter.page + 1 })}`} className={buttonClass("ghost", "sm")}>Next</Link> : null}
          </div>
        </nav>
      </Card>

      {active.length ? (
        <Card className="mt-6">
          <CardHeader title="Import from CSV" description="All rows are validated first; if any row is invalid nothing is imported." />
          <div className="p-5">
            <ImportForm accounts={active} />
          </div>
        </Card>
      ) : null}
    </>
  );
}
