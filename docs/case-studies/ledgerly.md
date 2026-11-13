# Ledgerly — Case Study

## The problem

Personal finance tools fail in two ways: they get the numbers subtly wrong, or they show numbers without meaning. Ledgerly is built to do neither. Every cent is exact, every total reconciles, and every insight is a comparison the user can verify from their own transactions.

## Target users and requirements

Individuals and households who want a clear picture of where money goes. Requirements:

- Multiple financial accounts (checking, savings, credit, cash, investment) with opening balances
- Income and expense transactions with categories, merchants and dates
- Monthly budgets per expense category
- Dashboard: income, expenses, net cash flow, savings rate, net worth
- Cash-flow analytics, spending by category, 12-month reports
- Explainable spending insights
- Transaction filtering (account, category, type, date range, text search) with pagination
- CSV import and export

## UX decisions

- **Month as the unit of attention.** The overview and budgets pages are navigated month by month via `?month=YYYY-MM`, so a specific month can be bookmarked.
- **Filters are a GET form.** Filter state lives in the URL; it survives refreshes, works without JavaScript and is reused verbatim by the CSV export link, so *"export what I'm looking at"* is literally true.
- **Fast entry.** The transaction form keeps the date and account, resets the rest after a successful save, and shows category choices filtered to the selected income/expense type.
- **Imports are all-or-nothing, and the error list says exactly which lines to fix.**

## Architecture

```
src/lib/money.ts                 parsing / formatting / conversion — no floats
src/lib/csv.ts                   RFC 4180 parser and injection-safe serializer
src/features/ledgerly/domain.ts  balances, summaries, cash flow, budgets, insights (pure)
src/features/ledgerly/csv-import.ts  row validation (pure)
src/features/ledgerly/service.ts Prisma queries, ownership checks, transactions
src/features/ledgerly/actions.ts thin server actions
src/app/apps/ledgerly/...        pages + /transactions/export route handler
```

## Database design

```
LedgerProfile (userId unique, currency)
LedgerAccount (userId, name, type, openingBalance NUMERIC(14,2), archived)  @@unique(userId, name)
LedgerCategory (userId, name, flow, color)                                  @@unique(userId, name, flow)
LedgerTransaction (userId, accountId, categoryId?, flow, amount NUMERIC(14,2), occurredOn DATE, …)
LedgerBudget (userId, categoryId, month DATE, amount NUMERIC(14,2))         @@unique(userId, categoryId, month)
```

- **Amounts are always positive**; direction is the `flow` enum (`INCOME` / `EXPENSE`). A `CHECK ("amount" > 0)` constraint enforces it, so a sign bug can never silently flip a balance.
- `occurredOn` is a SQL `DATE`, not a timestamp: a transaction happens on a day, and storing a time would invite time-zone off-by-one errors in monthly reports.
- `userId` is denormalised onto transactions so every query is scoped by an indexed `userId` without joining accounts — and so ownership filters are trivial to get right.
- Indexes: `(userId, occurredOn)` for reports and listing, `accountId` and `categoryId` for balances and breakdowns.

## Decimal-safe money

This is the defining technical decision (see also the note *Money is not a float*).

| Layer | Representation |
| --- | --- |
| Postgres | `NUMERIC(14,2)` |
| TypeScript | integer cents |
| UI | `Intl.NumberFormat`, dividing by 100 only at the edge |

`parseAmountToCents("0.29")` parses the digits of the string rather than computing `0.29 * 100` (which is `28.999999999999996`). `decimalToCents` converts Prisma `Decimal` values by splitting their string form. Aggregations (`groupBy` + `_sum`) run in Postgres on `NUMERIC`, so totals are exact before they ever reach JavaScript.

## Balances, reports and insights

- **Balance** = opening balance + Σ income − Σ expenses per account, computed with one `groupBy(["accountId", "flow"])` query for all accounts.
- **Cash flow** buckets transactions into zero-filled months so charts never skip a quiet month.
- **Budgets** classify spending as `under`, `near` (≥ 85%) or `over`.
- **Insights** are deterministic comparisons: month-over-month spending change (only reported above 5%), the category that grew the most (above $10), over-budget categories and the savings rate against the common 20% guideline. Each insight's text contains the numbers it was derived from.

## CSV import and export

**Export** streams the current filter's transactions from a route handler with `Content-Disposition: attachment`. Signed amounts (negative = expense) make the file readable in any spreadsheet. Text cells beginning with `=`, `+`, `-`, `@`, tab or CR are prefixed with `'` to neutralise **CSV formula injection**; the amount column is exempt because it is numeric by construction.

**Import** is designed to be safe and predictable:

1. Size limit (1 MB) and a row limit (2,000).
2. A real RFC 4180 parser (quoted fields, escaped quotes, embedded newlines, CRLF, BOM).
3. Every row is validated in memory — impossible dates like `2026-02-30` are rejected rather than rolled over.
4. Account names must exist (creating accounts implicitly would hide typos); unknown categories are created.
5. Only if *every* row is valid are rows inserted — in a single transaction with `createMany`, tagged with an `importBatch` id.

An integration test exports a user's ledger, imports it into a second user's account, compares balances, then appends one bad line and proves nothing is written.

## Security

- Every query is scoped by `userId` from the session.
- Foreign keys supplied by the client (`accountId`, `categoryId`) are verified to belong to the user before use; an attempt to post into another user's account returns *"Account not found"* (tested).
- Deletes and archive toggles use `deleteMany/updateMany({ where: { id, userId } })` and check the affected count, which makes cross-user ids inert.
- The export route returns 401 without a session and sets `Cache-Control: no-store`.
- Imports are rate limited per user.

## Testing

- **Unit:** money parsing (including the 0.1 + 0.2 case), decimal conversion, CSV parser edge cases and injection escaping, balances, cash-flow bucketing, budget classification, insight generation, CSV row validation with line numbers.
- **Integration:** exact balances with fractional amounts, ownership/IDOR attempts, filtering and totals, budget upsert semantics, report contents, export→import round trip and all-or-nothing behaviour, the database CHECK constraint.
- **E2E:** add a transaction (with a validation error first), filter to it, export CSV, delete it.

## Trade-offs

- **Single currency per workspace.** Multi-currency needs exchange-rate history and per-report conversion; it was deliberately out of scope.
- **No transfers between accounts.** A transfer is two linked transactions; modelling it properly (one logical event, two ledger lines) is the next feature.
- **Reports computed on request.** Fine for personal-scale data; at larger scale monthly aggregates would be materialised.

## Future improvements

Transfers as linked double-entry pairs; recurring transactions; bank feeds via a provider such as Plaid; import mapping UI for arbitrary bank CSV formats; materialised monthly aggregates.

## Lessons learned

Correctness in finance comes from *boundaries*: decide where each representation lives (string at input, integer in code, NUMERIC in storage, formatted at display) and never let values cross a boundary implicitly. Validation-before-write plus a single transaction turned the riskiest feature — bulk import — into the most predictable one.
