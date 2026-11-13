/** Helpers for the ?month=YYYY-MM query parameter shared by Ledgerly pages. */
export function parseMonthParam(value: string | string[] | undefined): Date {
  const v = Array.isArray(value) ? value[0] : value;
  if (v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v)) return new Date(`${v}-01T00:00:00Z`);
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function monthParam(d: Date): string {
  return d.toISOString().slice(0, 7);
}

export function shiftMonth(d: Date, n: number): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
}

export function monthLabel(d: Date, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat("en-GB", { month: style, year: "numeric", timeZone: "UTC" }).format(d);
}
