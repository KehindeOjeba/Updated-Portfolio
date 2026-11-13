import { parseCsv } from "@/lib/csv";
import { parseSignedAmountToCents, type Cents } from "@/lib/money";
import type { Flow } from "./domain";

export const CSV_HEADER = ["date", "description", "amount", "category", "account", "merchant"] as const;
export const MAX_IMPORT_ROWS = 2000;

export type ImportRow = {
  line: number;
  occurredOn: Date;
  description: string;
  flow: Flow;
  amountCents: Cents;
  category: string | null;
  account: string;
  merchant: string | null;
};

export type ImportResult = { rows: ImportRow[]; errors: { line: number; message: string }[] };

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseIsoDate(value: string): Date | null {
  const m = DATE_RE.exec(value.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  // Reject impossible dates like 2026-02-30 which Date would silently roll over.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date;
}

/**
 * Validates every row before anything touches the database. Signed amounts:
 * negative = expense, positive = income (the format our exporter produces).
 * `defaultAccount` is used when the account column is blank.
 */
export function parseTransactionsCsv(text: string, defaultAccount: string): ImportResult {
  let table: string[][];
  try {
    table = parseCsv(text);
  } catch (e) {
    return { rows: [], errors: [{ line: 0, message: (e as Error).message }] };
  }
  if (table.length === 0) return { rows: [], errors: [{ line: 0, message: "The file is empty." }] };

  const header = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const required = ["date", "description", "amount"];
  const missing = required.filter((r) => idx(r) === -1);
  if (missing.length) {
    return { rows: [], errors: [{ line: 1, message: `Missing required column(s): ${missing.join(", ")}` }] };
  }
  if (table.length - 1 > MAX_IMPORT_ROWS) {
    return { rows: [], errors: [{ line: 0, message: `Too many rows (max ${MAX_IMPORT_ROWS}).` }] };
  }

  const rows: ImportRow[] = [];
  const errors: ImportResult["errors"] = [];
  const get = (r: string[], name: string) => {
    const i = idx(name);
    return i === -1 ? "" : (r[i] ?? "").trim();
  };

  table.slice(1).forEach((r, i) => {
    const line = i + 2;
    const occurredOn = parseIsoDate(get(r, "date"));
    const description = get(r, "description").replace(/^'/, "");
    const signed = parseSignedAmountToCents(get(r, "amount"));
    if (!occurredOn) return void errors.push({ line, message: "Date must be YYYY-MM-DD" });
    if (!description) return void errors.push({ line, message: "Description is required" });
    if (description.length > 200) return void errors.push({ line, message: "Description is too long" });
    if (signed === null || signed === 0) return void errors.push({ line, message: "Amount must be a non-zero number with at most 2 decimals" });
    rows.push({
      line,
      occurredOn,
      description,
      flow: signed < 0 ? "EXPENSE" : "INCOME",
      amountCents: Math.abs(signed),
      category: get(r, "category").replace(/^'/, "") || null,
      account: get(r, "account").replace(/^'/, "") || defaultAccount,
      merchant: get(r, "merchant").replace(/^'/, "") || null,
    });
  });
  return { rows, errors };
}
