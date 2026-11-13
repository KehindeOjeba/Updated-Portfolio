---
title: Money is not a float
summary: How Ledgerly keeps every cent exact — from the HTML input, through TypeScript, into a NUMERIC column and back out to CSV.
date: 2026-11-11
tags: Ledgerly, Data integrity, TypeScript
---

In JavaScript, `0.1 + 0.2 === 0.30000000000000004`. That is not a JavaScript bug; it is how IEEE-754 binary floating point represents decimal fractions. For a finance product it is unacceptable, because rounding errors compound across thousands of transactions and reports stop reconciling.

## The rule

**No monetary value ever passes through a binary float.** Ledgerly uses three representations, each at a clear boundary:

| Layer | Representation | Why |
| --- | --- | --- |
| Database | `NUMERIC(14,2)` | Exact decimal arithmetic in SQL aggregates |
| TypeScript | integer cents (`number`) | Integers are exact up to 2⁵³ |
| Display | `Intl.NumberFormat` | Division by 100 happens only at the edge |

## Parsing without floats

The obvious `Math.round(parseFloat(input) * 100)` already loses: `0.29 * 100` is `28.999999999999996`. Instead, the input string is parsed digit by digit:

```ts
const AMOUNT_RE = /^(\d{1,12})(?:\.(\d{1,2}))?$/;
const whole = Number(match[1]);
const frac = Number((match[2] ?? "").padEnd(2, "0"));
return whole * 100 + frac;
```

The same idea runs in reverse when a Prisma `Decimal` comes back from Postgres: `decimalToCents` splits the decimal *string* rather than converting it to a number first.

## Aggregates stay in the database

Balances and report totals use `groupBy` with `_sum`, so Postgres adds `NUMERIC` values exactly. The result is converted to cents once. A unit test asserts that `0.1 + 0.2` becomes `"0.30"` end to end — a small test that documents the whole design.

## Constraints as documentation

Amounts are always stored positive; direction lives in a separate `flow` column (`INCOME` / `EXPENSE`). A `CHECK ("amount" > 0)` constraint in the migration means a sign bug can never silently flip someone's balance.
