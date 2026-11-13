/**
 * Minimal RFC 4180 CSV parser/serializer.
 * - Handles quoted fields, escaped quotes (""), embedded commas and newlines, CRLF.
 * - Serializer neutralises spreadsheet formula injection (CWE-1236) by prefixing
 *   text cells that start with = + - @ tab or CR with a single quote.
 */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const s = text.replace(/^﻿/, ""); // strip UTF-8 BOM

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === "") {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new Error("Malformed CSV: unterminated quoted field");
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop fully empty lines.
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value: string | number | null | undefined, opts: { numeric?: boolean } = {}): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (!opts.numeric && FORMULA_PREFIX.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: (string | number | null)[][], numericColumns: number[] = []): string {
  const numeric = new Set(numericColumns);
  const lines = [header.map((h) => escapeCsvCell(h)).join(",")];
  for (const r of rows) lines.push(r.map((c, i) => escapeCsvCell(c, { numeric: numeric.has(i) })).join(","));
  return lines.join("\r\n") + "\r\n";
}
