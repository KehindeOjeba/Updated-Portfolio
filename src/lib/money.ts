/**
 * Decimal-safe money helpers.
 *
 * Storage: Postgres NUMERIC(14,2) (Prisma `Decimal`).
 * Arithmetic: integer minor units ("cents") as JS numbers. Integers are exact up to
 * Number.MAX_SAFE_INTEGER (≈ 9.0e15 cents ≈ 90 trillion), far beyond NUMERIC(14,2).
 * Conversion never passes through binary floating point: strings are parsed digit-wise.
 */

export type Cents = number;

const AMOUNT_RE = /^(\d{1,12})(?:\.(\d{1,2}))?$/;
export const MAX_CENTS = 99_999_999_999_99; // NUMERIC(14,2) upper bound

/** Parse user input like "1,234.5", "$12", "12.05" into cents. Returns null if invalid or negative. */
export function parseAmountToCents(input: string): Cents | null {
  const cleaned = input.trim().replace(/^[$£€]/, "").replace(/,/g, "");
  const match = AMOUNT_RE.exec(cleaned);
  if (!match) return null;
  const whole = Number(match[1]);
  const frac = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = whole * 100 + frac;
  return cents <= MAX_CENTS ? cents : null;
}

/** Parse a signed amount ("-12.30", "(12.30)") used by CSV import. */
export function parseSignedAmountToCents(input: string): Cents | null {
  let s = input.trim();
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith("-")) {
    negative = !negative;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }
  const cents = parseAmountToCents(s);
  if (cents === null) return null;
  return negative ? -cents : cents;
}

/** Convert a Prisma Decimal / numeric string to cents without float rounding. */
export function decimalToCents(value: { toString(): string } | string): Cents {
  const s = typeof value === "string" ? value : value.toString();
  const negative = s.startsWith("-");
  const [whole = "0", frac = ""] = (negative ? s.slice(1) : s).split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0").slice(0, 2));
  return negative ? -cents : cents;
}

/** Cents → "1234.56" for writing to a NUMERIC column. */
export function centsToDecimalString(cents: Cents): string {
  if (!Number.isSafeInteger(cents)) throw new RangeError("cents must be a safe integer");
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const s = `${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
  return negative ? `-${s}` : s;
}

export function formatMoney(cents: Cents, currency = "USD", options: { signed?: boolean; compact?: boolean } = {}): string {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: options.compact ? "compact" : "standard",
    maximumFractionDigits: options.compact ? 1 : 2,
    minimumFractionDigits: options.compact ? 0 : 2,
    signDisplay: options.signed ? "exceptZero" : "auto",
  });
  // Formatting divides by 100 only at the display edge.
  return formatter.format(cents / 100);
}

export function sumCents(values: Cents[]): Cents {
  return values.reduce((acc, v) => acc + v, 0);
}

/** Integer percentage of part/whole with banker-free rounding; 0 when whole is 0. */
export function percent(part: Cents, whole: Cents): number {
  if (whole === 0) return 0;
  return Math.round((part / whole) * 1000) / 10;
}
