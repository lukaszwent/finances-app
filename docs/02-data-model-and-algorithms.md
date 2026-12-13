# 02. Data Model & Financial Algorithms

## 1. Golden Rule of Monetary Arithmetic (`MoneyCents`)

IEEE-754 floating-point arithmetic in JavaScript/TypeScript introduces rounding errors (`0.1 + 0.2 === 0.30000000000000004`), which is unacceptable in a finance app.

- **In the database and throughout all business logic**, every monetary amount is stored as an integer representing **cents/grosze** (`type MoneyCents = number`, e.g. `350000` represents `3 500,00 zł`).
- Conversion to decimal format (`3 500,00 zł`) happens **exclusively at the UI boundary** (display formatting and form input parsing).
- When splitting amounts by ratios (e.g. `100 cents / 3` or `61.37%`), we use the **Largest Remainder Method** so the rounded parts **always** sum to the exact total cents.

---

## 2. Data Schema (IndexedDB / Dexie.js Entities)

All entities extend a shared sync-ready contract:

```typescript
export type YearMonth =
  `${number}-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12'}`;
export type MoneyCents = number; // integer (cents / grosze)

export interface BaseEntity {
  id: string; // crypto.randomUUID()
  createdAt: number; // Unix timestamp (ms)
  updatedAt: number; // Unix timestamp (ms) - essential for future sync
  deletedAt: number | null; // Soft-delete for sync
}
```

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    MEMBER ||--o{ MONTHLY_INCOME : "earns income"
    MEMBER ||--o{ PAYMENT_DESTINATION : "owns account"
    MEMBER ||--o{ MONTHLY_OBLIGATION : "pays bill"
    MEMBER ||--o{ SHARED_EXPENSE : "pays in Tricount"
    PAYMENT_DESTINATION ||--o{ OBLIGATION_TEMPLATE : "payment target"
    PAYMENT_DESTINATION ||--o{ MONTHLY_OBLIGATION : "target account"
    CATEGORY ||--o{ OBLIGATION_TEMPLATE : "categorizes"
    CATEGORY ||--o{ SHARED_EXPENSE : "categorizes"
    OBLIGATION_TEMPLATE ||--o{ MONTHLY_OBLIGATION : "generates monthly"
```

### `FinancesDatabase` Tables

#### 2.1. `members` – Household Members (2 people)

- `id: string` (UUID)
- `name: string` (e.g. `"Łukasz"`, `"Ania"`)
- `colorHex: string` (identifying color on charts and timelines)
- `roleOrder: 1 | 2` (display order: Person 1, Person 2)
- `defaultPersonalAccountId: string | null`

#### 2.2. `paymentDestinations` – Bank Accounts & Payment Targets ("Where to pay")

- `id: string` (UUID)
- `name: string` (e.g. `"Joint Account ING"`, `"mBank Łukasz"`, `"HOA"`, `"Energy Provider eBOK"`)
- `kind: 'PERSONAL_ACCOUNT' | 'JOINT_ACCOUNT' | 'EXTERNAL_PAYEE'`
- `ownerMemberId: string | null` (for `PERSONAL_ACCOUNT` points to the owner; `null` for `JOINT_ACCOUNT` and `EXTERNAL_PAYEE`)
- `accountNumberOrHint: string` (optional account number or hint, e.g. `"Ends with ...4820"` or `"Auto-debit"`)

#### 2.3. `categories` – Financial Categories

- `id: string` (UUID)
- `name: string` (e.g. `"Mortgage"`, `"Insurance"`, `"HOA / Rent"`, `"Electricity & Utilities"`, `"Food & Home"`, `"Transport"`, `"Entertainment"`, `"Other"`)
- `icon: string` (Material Symbols icon name, e.g. `"home"`, `"bolt"`, `"restaurant"`)
- `isSystem: boolean`

#### 2.4. `monthlyIncomes` – Monthly Income & Ratio Overrides

- `id: string` (UUID)
- `yearMonth: YearMonth` (e.g. `"2026-12"`)
- `memberId: string`
- `title: string` (e.g. `"Base salary"`, `"Quarterly bonus"`)
- `amountCents: MoneyCents`
- `expectedDayOfMonth: number` (`1..31`, e.g. `10` – expected payday)
- `isRecurringDefault: boolean` (whether to auto-copy when initializing the next month)
- `receivedAt: string | null` (ISO date when income was confirmed)

Additional `monthlySettings` table (`id` / `yearMonth`):

- `yearMonth: YearMonth`
- `ratioMode: 'BY_INCOME' | 'CUSTOM'` (default `'BY_INCOME'`, with option to freeze a custom ratio e.g. `6000 : 4000` basis points = `60.00% : 40.00%`).
- `customShareBpsMember1: number | null` (`0..10000` basis points, where `10000 = 100.00%`).

#### 2.5. `obligationTemplates` – Templates for Fixed, Variable (Electricity) & Joint Pool Costs

Represents long-term recurring household payment rules:

- `id: string` (UUID)
- `name: string` (e.g. `"Mortgage"`, `"Life Insurance"`, `"HOA"`, `"Electricity"`, `"Joint Account – Groceries"`)
- `categoryId: string`
- `kind: 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL'`
- `defaultAmountCents: MoneyCents` (fixed amount or baseline estimate for variable bills)
- `billingCycle: 'MONTHLY' | 'BIMONTHLY' | 'QUARTERLY' | 'IRREGULAR'`
- `variableStrategy: 'NONE' | 'ESTIMATE_THEN_ACTUAL' | 'INVOICE_ONLY' | 'MONTHLY_RESERVE'`
  - `'NONE'` – standard fixed bills and budget pools.
  - `'ESTIMATE_THEN_ACTUAL'` – starts the month with an estimate (e.g. 3-invoice average or `defaultAmountCents`), then updates to actual when the bill arrives.
  - `'INVOICE_ONLY'` – `0 zł` in non-billing months; payment appears only after entering the invoice (e.g. bimonthly electricity).
  - `'MONTHLY_RESERVE'` – sets aside a fixed monthly reserve into the Joint Account, which later pays the actual invoice.
- `dueDayOfMonth: number` (`1..31`, e.g. `10`, `15`, `24`)
- `paymentDestinationId: string` (where to pay / which account is debited)
- `payerAssignmentMode: 'AUTO' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT'`
- `pinnedMemberId: string | null` (when `'PINNED_MEMBER'`, e.g. mortgage always assigned to Person 1)
- `isActive: boolean`
- `activeFromMonth: YearMonth`

#### 2.6. `monthlyObligations` – Concrete Monthly Plan & Execution (`YYYY-MM`)

Each month holds its own snapshots generated from templates so **changing a mortgage or rent rate in January 2027 never alters historical data for December 2026**:

- `id: string` (UUID)
- `yearMonth: YearMonth`
- `templateId: string | null` (`null` for one-off major monthly budget items)
- `name: string`
- `categoryId: string`
- `kind: 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL'`
- `variableStrategy: 'NONE' | 'ESTIMATE_THEN_ACTUAL' | 'INVOICE_ONLY' | 'MONTHLY_RESERVE'`
- `plannedAmountCents: MoneyCents` (planned/estimated amount at start of month)
- `actualAmountCents: MoneyCents | null` (actual invoice amount once confirmed)
- `amountStatus: 'ESTIMATED' | 'CONFIRMED' | 'SKIPPED_CYCLE'`
- `dueDate: string` (`YYYY-MM-DD`, concrete due date for this month)
- `paymentDestinationId: string`
- `paymentNote: string` (e.g. `"Invoice #12/2026"`)
- `payerMode: 'AUTO' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT'`
- `assignedMemberId: string | null` (result of allocation engine or manual override)
- `paymentStatus: 'PENDING' | 'PAID'`
- `paidAt: string | null`
- `deltaAdjustmentExpenseId: string | null` (link to compensating Tricount record if a variable invoice changed after Joint Account deposits were made)

#### 2.7. `sharedExpenses` – Ad-Hoc Shared Expenses (Tricount Module)

- `id: string` (UUID)
- `date: string` (`YYYY-MM-DD`)
- `yearMonth: YearMonth` (index for fast monthly filtering)
- `title: string` (e.g. `"Lidl groceries"`, `"Pharmacy"`, `"Electricity invoice 12/2026 adjustment"`)
- `categoryId: string`
- `totalAmountCents: MoneyCents`
- `paidSource: 'MEMBER_PERSONAL' | 'JOINT_ACCOUNT'`
- `paidByMemberId: string | null` (populated when `paidSource === 'MEMBER_PERSONAL'`)
- `splitMode: 'EQUAL' | 'PROPORTIONAL' | 'EXACT' | 'PERCENTAGE' | 'FULL_FOR_MEMBER'`
- `owedByMember1Cents: MoneyCents` (exact computed share owed by Person 1)
- `owedByMember2Cents: MoneyCents` (exact computed share owed by Person 2; sum always equals `totalAmountCents`)
- `notes: string`

#### 2.8. `settlements` – Debt Settlements Between Partners ("Settle Up")

- `id: string` (UUID)
- `date: string` (`YYYY-MM-DD`)
- `yearMonth: YearMonth`
- `fromMemberId: string` (who paid the settlement)
- `toMemberId: string` (who received the settlement)
- `amountCents: MoneyCents`
- `note: string` (e.g. `"BLIK transfer – December settlement"`)

---

## 3. Mathematical Algorithms

### 3.1. Income Ratio Calculation

For month $M$:

1. Sum incomes of Person 1 ($I_1$) and Person 2 ($I_2$).
2. If mode is `BY_INCOME` and $I_1 + I_2 > 0$:
   $$w_1 = \frac{I_1}{I_1 + I_2}, \quad w_2 = \frac{I_2}{I_1 + I_2}$$
3. If $I_1 + I_2 = 0$, default to $w_1 = 0.5, w_2 = 0.5$.
4. For any amount $C$ (in cents), target shares are computed without losing a cent:
   - $S_1^{\text{raw}} = C \cdot w_1$, $S_2^{\text{raw}} = C \cdot w_2$
   - If fractional remainders are tied (`0.5` and `0.5`), assign the extra 1 cent to the person with the higher weight (or deterministically Person 1 when weights are equal); otherwise round by largest remainder so $S_1 + S_2 = C$.

---

### 3.2. Optimal Cost Allocation (`allocateMonthlyObligations`)

**Goal:** Assign direct bills (`FIXED_BILL` and `VARIABLE_BILL` not paid from the Joint Account) to Person 1 or Person 2 such that:

1. All manually pinned bills (`PINNED_MEMBER`, e.g. mortgage always on Person 1) are respected.
2. `AUTO` bills are distributed so neither person exceeds their target contribution $T_k$ (when mathematically possible), ensuring **all balancing happens solely through Joint Account deposits** (zero partner-to-partner transfers).

#### Step-by-Step Algorithm:

1. **Effective amount of each item $i$:**
   - If `amountStatus === 'SKIPPED_CYCLE'`, $c_i = 0$.
   - Otherwise $c_i = \text{actualAmountCents} \ ?? \ \text{plannedAmountCents}$.
2. **Total shared budget cost:**
   $$C_{\text{total}} = \sum_{i} c_i$$
3. **Target contribution per person:**
   $$T_1 = \text{round}(C_{\text{total}} \cdot w_1), \quad T_2 = C_{\text{total}} - T_1$$
4. **Required Joint Account pool ($P\_{\text{joint}}$):**
   Sum of all `'JOINT_POOL'` items plus any bills with `payerMode === 'JOINT_ACCOUNT'`.
5. **Initialize direct personal payments ($D_1, D_2$):**
   - Add `PINNED_MEMBER` bills to $D_1$ or $D_2$ respectively.
6. **Optimal assignment of `AUTO` bills:**
   - Since a household typically has 2–15 `AUTO` bills per month:
     - For $N \le 18$: find the exact optimum minimizing $\max(0, D_1 - T_1) + \max(0, D_2 - T_2)$, and secondarily balancing Joint Account buffers.
     - For $N > 18$: sort `AUTO` bills descending by amount and greedily assign each to the person $k \in \{1, 2\}$ with greater remaining headroom $(T_k - D_k)$.
7. **Final cashflows (Joint Account deposits & optional balancing transfer):**
   - **Case A (Standard: $D_1 \le T_1$ and $D_2 \le T_2$):**
     - Person 1 Joint Account deposit: $J_1 = T_1 - D_1$
     - Person 2 Joint Account deposit: $J_2 = T_2 - D_2$
     - Direct partner transfer: **`0,00 zł`** (since $J_1 + J_2 = P_{\text{joint}}$).
   - **Case B (One person overloaded, e.g. $D_1 > T_1$ due to a large mortgage):**
     - Person 1 Joint Account deposit: $J_1 = 0$
     - Person 2 Joint Account deposit: $J_2 = P_{\text{joint}}$
     - Direct balancing transfer from Person 2 to Person 1: $R_{2 \to 1} = D_1 - T_1$.

---

### 3.3. Tricount Balance Calculator (with Joint Account Support)

Let balance $B$ denote the net amount (in cents) that **Person 2 owes Person 1**:

- If $B > 0$: Person 2 owes Person 1 $B$.
- If $B < 0$: Person 1 owes Person 2 $|B|$.
- If $B = 0$: Both are settled.

How each operation affects $B$:

1. **Expense paid from Person 1's personal account (`paidSource = 'MEMBER_PERSONAL'`, `paidBy = Member 1`):**
   - Person 1 fronted the full `total`, of which Person 2's share is `owedByMember2Cents`.
   - $\Delta B = +\text{owedByMember2Cents}$.
2. **Expense paid from Person 2's personal account (`paidSource = 'MEMBER_PERSONAL'`, `paidBy = Member 2`):**
   - Person 2 fronted the full `total`, of which Person 1's share is `owedByMember1Cents`.
   - $\Delta B = -\text{owedByMember1Cents}$.
3. **Expense paid with the Joint Account card (`paidSource = 'JOINT_ACCOUNT'`):**
   - The Joint Account was already funded in the target budget ratio.
   - Shared expense in budget ratio -> $\Delta B = 0$ (reduces the Joint Account pool and counts toward analytics).
   - Personal expense paid from `JOINT_ACCOUNT` (`FULL_FOR_MEMBER`) -> generates either a Joint Account reimbursement item or a partner balance adjustment according to the form selection.
4. **Settlement (`Settlement`):**
   - Person 2 transfers $S$ to Person 1: $\Delta B = -S$.
   - Person 1 transfers $S$ to Person 2: $\Delta B = +S$.

---

### 3.4. Cashflow Timing Check (Pre-Payday Buffer)

Because each income has `expectedDayOfMonth` (e.g. `10th`) and each obligation has `dueDate` (e.g. mortgage on `05.12` or `10.12`, electricity on `24.12`), the schedule sorts events chronologically (`1..31`) per person:

- Computes the sum of a person's obligations due **before** their primary payday (`dueDay < incomeDay`).
- If obligations are due before salary arrives, the schedule highlights a clear warning: _"Required buffer on Person B's account before the 10th: 800,00 zł"_.
