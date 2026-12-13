# Task 04: Budget – Dual Incomes, Expected Paydays & Ratio Calculator

## 1. Objective

Build the first pillar of the `budget` domain: recording and updating monthly incomes for both partners (including expected payday, e.g. 10th of the month), auto-copying recurring salaries into new months, and computing **shared cost contribution ratios** (e.g. `60.00% : 40.00%`) with optional manual override.

---

## 2. Scope & File Structure

1. **Pure Ratio Calculation Logic (`domains/budget/util-ratio`):**
   - `src/app/domains/budget/util-ratio/calculate-household-ratio/calculate-household-ratio.ts`
   - `src/app/domains/budget/util-ratio/calculate-household-ratio/calculate-household-ratio.spec.ts`

2. **Budget Domain Models & Data Layer (`domains/budget/data`):**
   - `src/app/domains/budget/data/monthly-income.model.ts`
   - `src/app/domains/budget/data/monthly-settings.model.ts`
   - `src/app/domains/budget/data/budget.repository.ts` (`abstract class BudgetRepository`)
   - `src/app/domains/budget/data/dexie-budget/dexie-budget.repository.ts`
   - `src/app/domains/budget/data/budget-income/budget-income.store.ts` (reacts to `ActiveMonthStore.activeMonth()` and loads incomes and ratio settings for the selected `YearMonth`).

3. **UI & Smart Components (`domains/budget`):**
   - `src/app/domains/budget/ui-income-card/income-card.component.ts` – income card for one partner (income sources for the month, payday, "Received" status, add/edit/delete actions).
   - `src/app/domains/budget/ui-ratio-summary-bar/ratio-summary-bar.component.ts` – visual percentage split bar (e.g. `Łukasz 60% | Ania 40%`) with mode toggle: `By Income` vs `Custom Ratio`.
   - `src/app/domains/budget/feature-overview/budget-overview.page.ts` – `/budget` page integrating incomes and ratios (expanded with the allocation board in Task 06).

---

## 3. Implementation Details

- **New Month Initialization:**
  - When switching to a new month without income records, `BudgetIncomeStore` provides a _"Copy recurring incomes from previous month"_ action (or auto-initializes entries with `isRecurringDefault: true`).
- **Basis Points (`10000 = 100.00%`):**
  - `calculateHouseholdRatio(...)` returns both exact floating-point weights for downstream math and rounded basis-point shares summing to `10000` (e.g. `6667` and `3333` -> `66.67%` and `33.33%`).
- **Safety Fallback:**
  - When total monthly income is `0 zł`, the calculator returns a safe `50.00% / 50.00%` with `isFallbackEqual: true`, prompting the user in the UI to add income entries.

---

## 4. Acceptance Criteria

- [ ] Multiple income sources can be added for Person 1 and Person 2 in a given month (e.g. base salary on the 10th + bonus on the 25th).
- [ ] Updating an income amount immediately recalculates the ratio bar (e.g. `9 000 zł` and `6 000 zł` -> `60.00%` / `40.00%`).
- [ ] Users can switch a month to `CUSTOM` mode (e.g. fixed `50% / 50%` or `55% / 45%`) and revert to `BY_INCOME` in one click.
- [ ] Editing December income does not alter November records.
- [ ] Vitest unit tests verify ratio calculations for equal, unequal, and zero incomes.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
