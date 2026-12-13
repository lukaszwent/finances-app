# Task 08: Tricount Module – Shared Expenses, 5 Split Modes & Debt Settlements

## 1. Objective

Build a full **Tricount-style** shared expense tracker (`/tricount`) tailored to a couple with both personal accounts, a Joint Account, and an income-based budget ratio.

Users can quickly log an expense (who paid, from which source, what for, and how to split), see live **who owes whom** (both cumulative and for the active month), and record a settlement transfer (**"Settle up"**) in one click.

---

## 2. Scope & File Structure

1. **Budget Ratio Read Port (`domains/shared/data`):**
   - `src/app/domains/shared/data/household-ratio-read.port.ts` (`abstract class HouseholdRatioReadPort`) – exposes the couple's active split ratio for a given `YearMonth` without breaking Sheriff boundaries between `tricount` and `budget`, plus wiring `VariableBillAdjustmentPort` from Task 07.

2. **Expense Splitter & Net Balance Calculator (`domains/tricount/util-balance`):**
   - `src/app/domains/tricount/util-balance/split-expense/...`
   - `src/app/domains/tricount/util-balance/calculate-tricount-balance/...` (with `.spec.ts`)

3. **Models, Repository & Signal Store (`domains/tricount/data`):**
   - `src/app/domains/tricount/data/shared-expense.model.ts`
   - `src/app/domains/tricount/data/settlement.model.ts`
   - `src/app/domains/tricount/data/tricount.repository.ts` (`abstract class TricountRepository`)
   - `src/app/domains/tricount/data/dexie-tricount/dexie-tricount.repository.ts`
   - `src/app/domains/tricount/data/tricount/tricount.store.ts`

4. **UI & Smart Components (`domains/tricount`):**
   - `src/app/domains/tricount/ui-balance-banner/balance-banner.component.ts` – top summary card:
     - `0,00 zł`: _"You are all settled up!"_,
     - non-zero debt: e.g. _"Ania owes Łukasz: 142,50 zł"_ + **"Settle up"** button.
   - `src/app/domains/tricount/ui-expense-form-dialog/expense-form-dialog.component.ts` – quick add/edit expense form with live per-person preview:
     - Amount, Title, Category, Date,
     - **Paid by / source:** `Person 1 (personal)`, `Person 2 (personal)`, `Joint Account`,
     - **Split mode:**
       1. `Equal (50% / 50%)` – classic Tricount,
       2. `Proportional by income` (automatically fetches e.g. `60% / 40%` for the selected month),
       3. `Exact amounts (PLN)` – validates sum equals total amount,
       4. `Custom percentages (%)` – validates sum equals `100%`,
       5. `100% for one person` ("Paid in full for partner" or "Personal purchase from Joint Account").
   - `src/app/domains/tricount/ui-settle-up-dialog/settle-up-dialog.component.ts` – pre-filled settlement dialog with full current debt and transfer direction (supports partial settlements).
   - `src/app/domains/tricount/ui-activity-feed/activity-feed.component.ts` – chronological feed of expenses and settlements with category/payer filters.
   - `src/app/domains/tricount/feature-expenses/tricount.page.ts` – main `/tricount` page.

---

## 3. Implementation Details

- **Cumulative Net Balance:**
  - Unsettled debt from November carries over into December, so `TricountStore` calculates:
    - **Current total net balance** (across all non-deleted expenses and settlements) – determines who owes whom right now,
    - **Selected month summary** – purchases from the active `YearMonth`.
- **Joint Account Expenses:**
  - A shared expense paid from `JOINT_ACCOUNT` is logged in history (for Analytics!) and has `0,00 zł` impact on personal partner debt.
  - A personal expense (`FULL_FOR_MEMBER`) paid accidentally with the `JOINT_ACCOUNT` card automatically computes the adjustment owed to the other partner based on their Joint Account share (per `docs/02-data-model-and-algorithms.md`).

---

## 4. Acceptance Criteria

- [ ] Adding a `100,00 zł` expense paid by Person 1 in `50/50` mode immediately shows Person 2 owes Person 1 `50,00 zł`.
- [ ] Adding a `100,00 zł` expense paid by Person 1 in `Proportional` mode (`60/40`) shows Person 2 owes `40,00 zł`.
- [ ] Recording a full settlement ("Settle up") resets the net balance to `0,00 zł` and logs the settlement in activity history.
- [ ] All 5 split modes handle odd cents cleanly (e.g. `10,01 zł` split 50/50 -> `5,01 zł` and `5,00 zł`, always summing to `10,01 zł`).
- [ ] Vitest unit tests verify the balance calculator for personal expenses, joint expenses, partial settlements, and overpayments.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
