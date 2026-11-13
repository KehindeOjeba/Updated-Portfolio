import { describe, expect, it } from "vitest";
import { centsToDecimalString, decimalToCents, formatMoney, parseAmountToCents, parseSignedAmountToCents } from "@/lib/money";
import { escapeCsvCell, parseCsv, toCsv } from "@/lib/csv";
import { accountBalance, budgetProgress, buildInsights, cashflowByMonth, spendingByCategory, summarize, type LedgerTxn } from "@/features/ledgerly/domain";
import { parseTransactionsCsv } from "@/features/ledgerly/csv-import";

describe("money", () => {
  it("parses amounts without floating point error", () => {
    expect(parseAmountToCents("0.1")).toBe(10);
    expect(parseAmountToCents("0.29")).toBe(29); // 0.29 * 100 === 28.999999999999996 in floats
    expect(parseAmountToCents("1,234.56")).toBe(123456);
    expect(parseAmountToCents("$12")).toBe(1200);
  });
  it("rejects invalid amounts", () => {
    for (const bad of ["", "abc", "1.234", "-5", "1e5", "12.", "999999999999999"]) expect(parseAmountToCents(bad)).toBeNull();
  });
  it("parses signed amounts including accounting parentheses", () => {
    expect(parseSignedAmountToCents("-12.30")).toBe(-1230);
    expect(parseSignedAmountToCents("(12.30)")).toBe(-1230);
    expect(parseSignedAmountToCents("+5")).toBe(500);
  });
  it("round-trips decimals and cents", () => {
    expect(decimalToCents("1234.5")).toBe(123450);
    expect(decimalToCents("-0.07")).toBe(-7);
    expect(centsToDecimalString(-7)).toBe("-0.07");
    expect(centsToDecimalString(123450)).toBe("1234.50");
    expect(() => centsToDecimalString(1.5)).toThrow();
  });
  it("sums 0.1 + 0.2 exactly", () => {
    const total = [parseAmountToCents("0.1")!, parseAmountToCents("0.2")!].reduce((a, b) => a + b);
    expect(centsToDecimalString(total)).toBe("0.30");
  });
  it("formats currency", () => {
    expect(formatMoney(123456)).toBe("$1,234.56");
    expect(formatMoney(-500, "USD", { signed: true })).toBe("-$5.00");
  });
});

describe("csv", () => {
  it("parses quotes, embedded commas, newlines and CRLF", () => {
    const rows = parseCsv('a,b,c\r\n"x, y","he said ""hi""","multi\nline"\r\n');
    expect(rows).toEqual([
      ["a", "b", "c"],
      ["x, y", 'he said "hi"', "multi\nline"],
    ]);
  });
  it("throws on unterminated quotes", () => {
    expect(() => parseCsv('a,"b')).toThrow(/unterminated/);
  });
  it("neutralises formula injection but not numeric columns", () => {
    expect(escapeCsvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(escapeCsvCell("-12.00", { numeric: true })).toBe("-12.00");
    expect(toCsv(["n", "amount"], [["@SUM", "-1.00"]], [1])).toBe("n,amount\r\n'@SUM,-1.00\r\n");
  });
});

describe("ledger domain", () => {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  const txns: LedgerTxn[] = [
    { accountId: "a", categoryId: "salary", flow: "INCOME", amountCents: 500000, occurredOn: d("2026-03-01") },
    { accountId: "a", categoryId: "rent", flow: "EXPENSE", amountCents: 150000, occurredOn: d("2026-03-02") },
    { accountId: "a", categoryId: "food", flow: "EXPENSE", amountCents: 45025, occurredOn: d("2026-03-15") },
    { accountId: "a", categoryId: "food", flow: "EXPENSE", amountCents: 30000, occurredOn: d("2026-02-15") },
  ];

  it("computes balances and summaries", () => {
    expect(accountBalance(10000, txns)).toBe(10000 + 500000 - 150000 - 45025 - 30000);
    const march = summarize(txns.slice(0, 3));
    expect(march).toEqual({ incomeCents: 500000, expenseCents: 195025, netCents: 304975, savingsRate: 61 });
  });

  it("buckets cash flow by month with zero-filled gaps", () => {
    const flow = cashflowByMonth(txns, d("2026-04-10"), 4);
    expect(flow.map((f) => f.month)).toEqual(["2026-01", "2026-02", "2026-03", "2026-04"]);
    expect(flow[0]!.netCents).toBe(0);
    expect(flow[1]!.expenseCents).toBe(30000);
    expect(flow[2]!.netCents).toBe(304975);
  });

  it("classifies budget progress", () => {
    expect(budgetProgress(10000, 5000).status).toBe("under");
    expect(budgetProgress(10000, 9000).status).toBe("near");
    expect(budgetProgress(10000, 10001).status).toBe("over");
    expect(budgetProgress(10000, 12000).remainingCents).toBe(-2000);
  });

  it("produces explainable insights", () => {
    const current = summarize(txns.slice(0, 3));
    const previous = summarize(txns.slice(3));
    const insights = buildInsights({
      current,
      previous,
      currentByCategory: spendingByCategory(txns.slice(0, 3)),
      previousByCategory: spendingByCategory(txns.slice(3)),
      categoryNames: new Map([["rent", "Rent"], ["food", "Groceries"]]),
      overBudget: [{ name: "Groceries", overCents: 5025 }],
      format: (c) => formatMoney(c),
    });
    expect(insights.map((i) => i.title)).toEqual([
      "Spending up 550.1% vs last month",
      "Rent grew the most",
      "Groceries is over budget",
      "Saving 61% of income",
    ]);
  });
});

describe("ledger CSV import", () => {
  it("validates every row and reports line numbers", () => {
    const csv = [
      "date,description,amount,category,account",
      "2026-03-01,Salary,2500.00,Salary,Checking",
      "2026-03-02,Coffee,-4.50,Dining,",
      "2026-02-30,Bad date,-1.00,,",
      "2026-03-03,,-1.00,,",
      "2026-03-04,Zero,0,,",
      "2026-03-05,Too precise,-1.005,,",
    ].join("\n");
    const { rows, errors } = parseTransactionsCsv(csv, "Default");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ flow: "INCOME", amountCents: 250000, account: "Checking", category: "Salary" });
    expect(rows[1]).toMatchObject({ flow: "EXPENSE", amountCents: 450, account: "Default", category: "Dining" });
    expect(errors.map((e) => e.line)).toEqual([4, 5, 6, 7]);
  });
  it("rejects files missing required columns", () => {
    expect(parseTransactionsCsv("foo,bar\n1,2", "A").errors[0]!.message).toMatch(/date, description, amount/);
  });
});
