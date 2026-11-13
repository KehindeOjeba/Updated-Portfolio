import { beforeAll, describe, expect, it } from "vitest";
import { db, makeUser } from "./helpers";
import { createAccount, createTransaction, ensureWorkspace, exportCsv, getBudgets, getReport, importCsv, listAccountsWithBalances, listCategories, listTransactions, upsertBudget, deleteTransaction } from "@/features/ledgerly/service";

let alice: { id: string };
let bob: { id: string };
let checking: { id: string };

beforeAll(async () => {
  alice = await makeUser("Alice");
  bob = await makeUser("Bob");
  await ensureWorkspace(alice.id);
  await ensureWorkspace(bob.id);
  checking = await createAccount(alice.id, { name: "Checking", type: "CHECKING", openingBalance: "100.10" });
});

describe("ledgerly", () => {
  it("creates default categories once (idempotent workspace)", async () => {
    await ensureWorkspace(alice.id);
    const cats = await listCategories(alice.id);
    expect(cats.length).toBe(11);
  });

  it("computes exact balances with decimal amounts", async () => {
    const cats = await listCategories(alice.id);
    const groceries = cats.find((c) => c.name === "Groceries")!;
    const salary = cats.find((c) => c.name === "Salary")!;
    await createTransaction(alice.id, { accountId: checking.id, categoryId: groceries.id, flow: "EXPENSE", amount: "0.10", occurredOn: "2026-03-05", description: "Gum" });
    await createTransaction(alice.id, { accountId: checking.id, categoryId: groceries.id, flow: "EXPENSE", amount: "0.20", occurredOn: "2026-03-06", description: "Mint" });
    await createTransaction(alice.id, { accountId: checking.id, categoryId: salary.id, flow: "INCOME", amount: "1,000.00", occurredOn: "2026-03-01", description: "Pay" });
    const [acct] = await listAccountsWithBalances(alice.id);
    expect(acct!.balanceCents).toBe(10010 - 10 - 20 + 100000); // 1099.80, exact
  });

  it("rejects mismatched categories and other users' accounts", async () => {
    const cats = await listCategories(alice.id);
    const salary = cats.find((c) => c.name === "Salary")!;
    await expect(createTransaction(alice.id, { accountId: checking.id, categoryId: salary.id, flow: "EXPENSE", amount: "5", occurredOn: "2026-03-01", description: "x" })).rejects.toThrow(/does not match/);
    await expect(createTransaction(bob.id, { accountId: checking.id, flow: "EXPENSE", amount: "5", occurredOn: "2026-03-01", description: "IDOR" })).rejects.toThrow(/Account not found/);
    await expect(createTransaction(alice.id, { accountId: checking.id, flow: "EXPENSE", amount: "1.234", occurredOn: "2026-03-01", description: "x" })).rejects.toThrow();
  });

  it("filters, paginates and totals transactions", async () => {
    const all = await listTransactions(alice.id, { page: 1 });
    expect(all.total).toBe(3);
    expect(all.totals).toEqual({ incomeCents: 100000, expenseCents: 30 });
    const search = await listTransactions(alice.id, { page: 1, q: "mint" });
    expect(search.rows.map((r) => r.description)).toEqual(["Mint"]);
    const bobView = await listTransactions(bob.id, { page: 1 });
    expect(bobView.total).toBe(0);
  });

  it("tracks budgets against spending", async () => {
    const groceries = (await listCategories(alice.id)).find((c) => c.name === "Groceries")!;
    await upsertBudget(alice.id, { categoryId: groceries.id, month: "2026-03", amount: "0.25" });
    await upsertBudget(alice.id, { categoryId: groceries.id, month: "2026-03", amount: "0.20" }); // update, not duplicate
    const budgets = await getBudgets(alice.id, new Date("2026-03-01T00:00:00Z"));
    expect(budgets).toHaveLength(1);
    expect(budgets[0]).toMatchObject({ budgetCents: 20, spentCents: 30, status: "over", remainingCents: -10 });
  });

  it("builds a report with cash flow and insights", async () => {
    const r = await getReport(alice.id, new Date("2026-03-01T00:00:00Z"), 3);
    expect(r.summary).toMatchObject({ incomeCents: 100000, expenseCents: 30 });
    expect(r.cashflow.map((m) => m.month)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(r.insights.some((i) => i.title.includes("over budget"))).toBe(true);
  });

  it("round-trips CSV export → import and is all-or-nothing", async () => {
    const csv = await exportCsv(alice.id, { page: 1 });
    expect(csv.split("\r\n")[0]).toBe("date,description,amount,category,account,merchant");
    expect(csv).toContain("2026-03-05,Gum,-0.10,Groceries,Checking,");

    const savings = await createAccount(bob.id, { name: "Checking", type: "SAVINGS", openingBalance: "0" });
    const ok = await importCsv(bob.id, csv, savings.id);
    expect(ok).toEqual({ imported: 3, errors: [] });
    const [bobAcct] = await listAccountsWithBalances(bob.id);
    expect(bobAcct!.balanceCents).toBe(100000 - 30);

    const bad = csv + "2026-13-01,Broken,-1.00,,Checking,\r\n";
    const result = await importCsv(bob.id, bad, savings.id);
    expect(result.imported).toBe(0);
    expect(result.errors[0]!.message).toMatch(/YYYY-MM-DD/);
    expect((await listTransactions(bob.id, { page: 1 })).total).toBe(3); // nothing partial was written
  });

  it("rejects unknown accounts in imports and deletes only owned transactions", async () => {
    const savings = await db.ledgerAccount.findFirstOrThrow({ where: { userId: bob.id } });
    const r = await importCsv(bob.id, "date,description,amount,account\n2026-03-01,X,-1.00,Nope\n", savings.id);
    expect(r.errors[0]!.message).toMatch(/Unknown account/);
    const aliceTxn = await db.ledgerTransaction.findFirstOrThrow({ where: { userId: alice.id } });
    await expect(deleteTransaction(bob.id, aliceTxn.id)).rejects.toThrow(/not found/);
  });

  it("enforces positive amounts at the database level", async () => {
    await expect(db.ledgerTransaction.create({ data: { userId: alice.id, accountId: checking.id, flow: "EXPENSE", amount: "-5.00", occurredOn: new Date(), description: "bypass" } })).rejects.toThrow();
  });
});
