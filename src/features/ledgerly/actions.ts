"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { AppError, runAction, type ActionResult, withValues } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { createAccount, createTransaction, deleteBudget, deleteTransaction, ensureWorkspace, importCsv, setAccountArchived, upsertBudget } from "./service";

async function actor() {
  const user = await requireUser("/apps/ledgerly");
  await ensureWorkspace(user.id);
  return user;
}

const refresh = () => revalidatePath("/apps/ledgerly", "layout");

export async function createTransactionAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await actor();
  return withValues(
    await runAction(async () => {
      await createTransaction(user.id, Object.fromEntries(formData));
      refresh();
    }, "Transaction added."),
    formData,
  );
}

export async function deleteTransactionAction(formData: FormData): Promise<void> {
  const user = await actor();
  await deleteTransaction(user.id, String(formData.get("id")));
  refresh();
}

export async function createAccountAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await actor();
  return withValues(
    await runAction(async () => {
      await createAccount(user.id, Object.fromEntries(formData));
      refresh();
    }, "Account created."),
    formData,
  );
}

export async function toggleAccountArchivedAction(formData: FormData): Promise<void> {
  const user = await actor();
  await setAccountArchived(user.id, String(formData.get("id")), formData.get("archived") === "true");
  refresh();
}

export async function upsertBudgetAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await actor();
  return withValues(
    await runAction(async () => {
      await upsertBudget(user.id, Object.fromEntries(formData));
      refresh();
    }, "Budget saved."),
    formData,
  );
}

export async function deleteBudgetAction(formData: FormData): Promise<void> {
  const user = await actor();
  await deleteBudget(user.id, String(formData.get("id")));
  refresh();
}

export async function importCsvAction(_prev: ActionResult<{ imported: number; errors: { line: number; message: string }[] }> | null, formData: FormData): Promise<ActionResult<{ imported: number; errors: { line: number; message: string }[] }>> {
  const user = await actor();
  return withValues(
    await runAction(async () => {
      await rateLimit(`ledger-import:${user.id}`, 20, 3600);
      const file = formData.get("file");
      if (!(file instanceof File) || file.size === 0) throw new AppError("Choose a CSV file to import.");
      if (file.size > 1024 * 1024) throw new AppError("CSV files must be 1 MB or smaller.");
      const result = await importCsv(user.id, await file.text(), String(formData.get("accountId") ?? ""));
      if (result.imported) refresh();
      return result;
    }),
    formData,
  );
}
