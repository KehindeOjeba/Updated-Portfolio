# Ledgerly — Interview Preparation

## 1. The 60-second explanation

> Ledgerly is a personal-finance app: accounts, transactions, budgets, reports and CSV import/export. The core engineering principle is that money never touches a binary float. Amounts are NUMERIC(14,2) in Postgres, integer cents in TypeScript, and only formatted at the edge. Totals are summed in the database. Imports validate every row first and then insert in one transaction, so a bad file changes nothing. Every query is scoped by the signed-in user, and any id the client sends is verified to belong to them.

## 2. Request flow — adding a transaction

1. `TransactionForm` (client) posts to `createTransactionAction`.
2. The action: `requireUser` → `ensureWorkspace` → `runAction(createTransaction(user.id, formData))` → `revalidatePath`.
3. `createTransaction`: Zod parses the form (the `money()` transformer turns "1,234.56" into `123456` cents or adds a field error), then `assertOwnership` checks the account (and category) belong to the user and the category's flow matches.
4. Prisma inserts with `amount: centsToDecimalString(cents)` → `"1234.56"` into `NUMERIC`.
5. On error the action returns `{ ok: false, error, fieldErrors, values }`; the form shows the error and keeps the user's input.

## 3. Architecture

`lib/money.ts` (conversion rules) · `lib/csv.ts` (RFC 4180) · `features/ledgerly/domain.ts` (balances, cash flow, budgets, insights) · `features/ledgerly/csv-import.ts` (row validation) · `service.ts` (queries + transactions) · `actions.ts` · pages and an export route handler.

## 4. Why these technologies

- **NUMERIC** for exact decimal storage and aggregation.
- **Integer cents** in JS because integers are exact up to 2⁵³ and arithmetic is fast and simple.
- **Route handler** for export (needs a file download response, not a page).
- **URL-driven filters** so state is shareable and the export reuses exactly the same filter.

## 5. Database

`LedgerAccount(openingBalance NUMERIC)`, `LedgerCategory(name, flow) unique per user`, `LedgerTransaction(flow, amount NUMERIC > 0, occurredOn DATE)`, `LedgerBudget unique(userId, categoryId, month)`. `userId` is on every row for cheap, safe scoping; `(userId, occurredOn)` index for reports.

## 6. Code walkthrough — parsing money without floats

```ts
const AMOUNT_RE = /^(\d{1,12})(?:\.(\d{1,2}))?$/;
export function parseAmountToCents(input: string): Cents | null {
  const cleaned = input.trim().replace(/^[$£€]/, "").replace(/,/g, "");
  const match = AMOUNT_RE.exec(cleaned);
  if (!match) return null;
  const whole = Number(match[1]);
  const frac = Number((match[2] ?? "").padEnd(2, "0"));
  return whole * 100 + frac;
}
```

`"0.29"` → `0 * 100 + 29 = 29`. The float approach `Math.round(0.29 * 100)` happens to round correctly here, but the multiplication itself yields `28.999999999999996` — the regex approach never creates the error in the first place, and it rejects 3-decimal inputs instead of silently rounding.

## 7. Code walkthrough — balances in one query

```ts
db.ledgerTransaction.groupBy({ by: ["accountId", "flow"], where: { userId }, _sum: { amount: true } })
```

Postgres sums NUMERIC exactly per (account, flow). The service converts each sum to cents once and computes `opening + income − expenses`.

## 8. Authentication & authorization

Shared session auth. Authorization here is **ownership**: every read/write filters by `userId`; client-supplied `accountId`/`categoryId` are verified with `findFirst({ where: { id, userId } })`; deletes use `deleteMany({ where: { id, userId } })` and check `count` — a cross-user id is a no-op that returns "not found".

## 9. Error handling

Zod transformers attach precise field errors ("Amount must be a positive amount with at most 2 decimals"). Unique violations on account names (`P2002`) become "An account with this name already exists". Imports return a structured list of line-numbered errors instead of throwing.

## 10. Security

IDOR protection (tested), CSV formula-injection escaping, size/row limits on import, rate-limited imports, `no-store` on exports, CHECK constraint on positive amounts.

## 11. Challenges

- **Float errors** — solved by boundary discipline (string → int → NUMERIC).
- **Atomic import** — validate everything in memory, then one `createMany` inside a transaction that also creates missing categories.
- **Impossible dates** — `new Date(Date.UTC(2026, 1, 30))` silently becomes 2 March; the parser re-checks the components.
- **Workspace provisioning race** — the layout and page both provisioned a new user's workspace concurrently; solved with `React.cache` + a race-safe get-or-create.

## 12. Alternatives

| Option | Trade-off |
| --- | --- |
| Store integer cents (`BIGINT`) in the DB | Also valid (Stripe does it); NUMERIC keeps SQL reports readable and decimal-native |
| decimal.js everywhere | Correct but heavier; integer cents are simpler for add/subtract |
| Signed amounts | Simpler sums, but sign bugs silently invert balances; explicit `flow` + CHECK is safer |
| Partial imports (skip bad rows) | Convenient but leaves users unsure what was imported |

## 13. Scaling

Materialise monthly aggregates per user/category; cursor pagination for very long ledgers; background import jobs for large files; read replicas for reports.

## 14. Interview questions

### Beginner
1. **Why not use JavaScript numbers with decimals for money?** Binary floating point can't represent most decimal fractions exactly; errors accumulate.
2. **How is a balance computed?** Opening balance + income − expenses for that account.
3. **What does the CSV export contain?** The currently filtered transactions with signed amounts (negative = expense).

### Intermediate
4. **What is CSV formula injection and how do you prevent it?** Spreadsheet apps execute cells starting with `=`, `+`, `-`, `@`; the exporter prefixes such text cells with `'`. Numeric columns are exempt because they're generated by us.
5. **Why is the import all-or-nothing?** So users never end up with half an import; it's also simpler to reason about and retry.
6. **How do you stop user A from writing into user B's account?** The service verifies the account belongs to the session user before inserting; it never trusts ids from the client.
7. **Why store `occurredOn` as DATE?** A transaction happens on a calendar day; timestamps introduce time-zone off-by-one errors in monthly reports.

### Advanced
8. **How would you support transfers?** One `Transfer` record with two linked ledger lines (out of A, into B) created in one transaction, excluded from income/expense reports.
9. **How would you support multiple currencies?** Store currency per account, keep an FX-rate table by date, convert at report time to the user's base currency, and never mix currencies in a SUM.
10. **How would you make imports idempotent?** Hash each row (date, amount, description, account) and add a unique index on (userId, hash), or store the file hash per import batch.
