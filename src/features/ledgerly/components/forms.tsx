"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createAccountAction, createTransactionAction, importCsvAction, upsertBudgetAction } from "@/features/ledgerly/actions";
import { Field, FormMessage, Input, Select, SubmitButton, fieldError, fieldValue } from "@/components/ui/form";

type Option = { id: string; name: string };
type Category = Option & { flow: "INCOME" | "EXPENSE" };

/** Resets a form after a successful submission so repeated entry is fast. */
function useResetOnSuccess(state: { ok: boolean } | null) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

export function TransactionForm({ accounts, categories, today }: { accounts: Option[]; categories: Category[]; today: string }) {
  const [state, action] = useActionState(createTransactionAction, null);
  const [flow, setFlow] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="grid gap-4 md:grid-cols-6" noValidate>
      <fieldset className="md:col-span-6">
        <legend className="sr-only">Type</legend>
        <div className="inline-flex rounded-full border border-line-strong p-1 text-sm">
          {(["EXPENSE", "INCOME"] as const).map((f) => (
            <label key={f} className={`cursor-pointer rounded-full px-4 py-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--color-accent)] ${flow === f ? "bg-paper text-ink" : "text-paper-2"}`}>
              <input type="radio" name="flow" value={f} checked={flow === f} onChange={() => setFlow(f)} className="sr-only" />
              {f === "EXPENSE" ? "Expense" : "Income"}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Description" name="description" className="md:col-span-2" error={fieldError(state, "description")}>
        <Input name="description" required maxLength={200} placeholder="e.g. Weekly groceries" error={fieldError(state, "description")}  defaultValue={fieldValue(state, "description")}/>
      </Field>
      <Field label="Amount" name="amount" error={fieldError(state, "amount")}>
        <Input name="amount" inputMode="decimal" required placeholder="0.00" error={fieldError(state, "amount")}  defaultValue={fieldValue(state, "amount")}/>
      </Field>
      <Field label="Date" name="occurredOn" error={fieldError(state, "occurredOn")}>
        <Input name="occurredOn" type="date" required defaultValue={fieldValue(state, "occurredOn") ?? today} error={fieldError(state, "occurredOn")} />
      </Field>
      <Field label="Account" name="accountId" error={fieldError(state, "accountId")}>
        <Select name="accountId" required error={fieldError(state, "accountId")} defaultValue={fieldValue(state, "accountId")}>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Category" name="categoryId">
        <Select name="categoryId" key={flow} defaultValue={fieldValue(state, "categoryId")}>
          <option value="">Uncategorised</option>
          {categories
            .filter((c) => c.flow === flow)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </Select>
      </Field>
      <Field label="Merchant (optional)" name="merchant" className="md:col-span-2">
        <Input name="merchant" maxLength={80}  defaultValue={fieldValue(state, "merchant")}/>
      </Field>
      <div className="flex items-end gap-3 md:col-span-4">
        <SubmitButton variant="accent" pendingLabel="Adding…">
          Add transaction
        </SubmitButton>
        <div className="flex-1">
          <FormMessage state={state} />
        </div>
      </div>
    </form>
  );
}

export function AccountForm() {
  const [state, action] = useActionState(createAccountAction, null);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="grid gap-4 md:grid-cols-4" noValidate>
      <Field label="Account name" name="name" error={fieldError(state, "name")}>
        <Input name="name" required maxLength={60} error={fieldError(state, "name")}  defaultValue={fieldValue(state, "name")}/>
      </Field>
      <Field label="Type" name="type">
        <Select name="type" defaultValue={fieldValue(state, "type") ?? "CHECKING"}>
          {["CHECKING", "SAVINGS", "CREDIT", "CASH", "INVESTMENT"].map((t) => (
            <option key={t} value={t}>
              {t.charAt(0) + t.slice(1).toLowerCase()}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Opening balance" name="openingBalance" hint="Negative for credit balances owed." error={fieldError(state, "openingBalance")}>
        <Input name="openingBalance" inputMode="decimal" defaultValue={fieldValue(state, "openingBalance") ?? "0.00"} error={fieldError(state, "openingBalance")} />
      </Field>
      <div className="flex items-end">
        <SubmitButton variant="accent" pendingLabel="Creating…">
          Create account
        </SubmitButton>
      </div>
      <div className="md:col-span-4">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function BudgetForm({ categories, month }: { categories: Option[]; month: string }) {
  const [state, action] = useActionState(upsertBudgetAction, null);
  return (
    <form action={action} className="grid gap-4 md:grid-cols-4" noValidate>
      <input type="hidden" name="month" value={month} />
      <Field label="Category" name="categoryId" className="md:col-span-2" error={fieldError(state, "categoryId")}>
        <Select name="categoryId" required error={fieldError(state, "categoryId")} defaultValue={fieldValue(state, "categoryId")}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Monthly limit" name="amount" error={fieldError(state, "amount")}>
        <Input name="amount" inputMode="decimal" required placeholder="0.00" error={fieldError(state, "amount")}  defaultValue={fieldValue(state, "amount")}/>
      </Field>
      <div className="flex items-end">
        <SubmitButton variant="accent" pendingLabel="Saving…">
          Save budget
        </SubmitButton>
      </div>
      <div className="md:col-span-4">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function ImportForm({ accounts }: { accounts: Option[] }) {
  const [state, action] = useActionState(importCsvAction, null);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="CSV file" name="file" hint="Columns: date, description, amount (negative = expense), category, account, merchant." className="md:col-span-2">
          <Input name="file" type="file" accept=".csv,text/csv" required />
        </Field>
        <Field label="Default account" name="accountId" hint="Used when the account column is blank.">
          <Select name="accountId" defaultValue={fieldValue(state, "accountId")}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <SubmitButton variant="ghost" pendingLabel="Importing…">
        Import CSV
      </SubmitButton>
      {state && !state.ok ? <FormMessage state={state} /> : null}
      {state?.ok ? (
        state.data.errors.length ? (
          <div role="alert" className="rounded-md border border-bad/30 bg-bad/10 p-3 text-sm">
            <p className="font-medium text-bad">Nothing was imported — fix these rows and try again:</p>
            <ul className="mt-2 space-y-1 text-xs text-paper-2">
              {state.data.errors.map((e, i) => (
                <li key={i}>
                  {e.line ? `Line ${e.line}: ` : ""}
                  {e.message}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p role="status" className="rounded-md border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok">
            Imported {state.data.imported} transactions.
          </p>
        )
      ) : null}
    </form>
  );
}
