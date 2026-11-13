import { requireUser } from "@/lib/auth/session";
import { listAccountsWithBalances } from "@/features/ledgerly/service";
import { toggleAccountArchivedAction } from "@/features/ledgerly/actions";
import { AccountForm } from "@/features/ledgerly/components/forms";
import { formatMoney } from "@/lib/money";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/form";

export default async function AccountsPage() {
  const user = await requireUser("/apps/ledgerly/accounts");
  const accounts = await listAccountsWithBalances(user.id);
  return (
    <>
      <PageHeader eyebrow="Accounts" title="Financial accounts" description="Balance = opening balance + income − expenses, computed with exact decimal arithmetic in Postgres." />
      <Card className="mb-6">
        <CardHeader title="New account" />
        <div className="p-5">
          <AccountForm />
        </div>
      </Card>
      <Card>
        <ul className="divide-y divide-line">
          {accounts.length === 0 ? <li className="p-8 text-center text-sm text-mute">No accounts yet.</li> : null}
          {accounts.map((a) => (
            <li key={a.id} className={`flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between ${a.archived ? "opacity-60" : ""}`}>
              <div>
                <p className="font-medium">
                  {a.name} {a.archived ? <Badge>Archived</Badge> : null}
                </p>
                <p className="text-xs text-mute">
                  {a.type.toLowerCase()} · opening {formatMoney(a.openingCents)} · {a.transactionCount} transactions
                </p>
              </div>
              <div className="flex items-center gap-4">
                <p className={`text-xl font-semibold tabular-nums ${a.balanceCents < 0 ? "text-bad" : ""}`}>{formatMoney(a.balanceCents)}</p>
                <form action={toggleAccountArchivedAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="archived" value={String(!a.archived)} />
                  <SubmitButton variant="ghost" pendingLabel="…" className="!px-3 !py-1.5 text-xs">
                    {a.archived ? "Restore" : "Archive"}
                  </SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
