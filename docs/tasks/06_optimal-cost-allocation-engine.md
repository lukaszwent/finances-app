# Task 06: Optimal Cost Allocation Engine & Assignment Board

## 1. Objective

Implement the core business feature of the app: the **Optimal Cost Allocation Engine** and interactive assignment board on `/budget`.

Using monthly incomes (ratios from Task 04) and monthly obligations (from Task 05), the app produces a clear payment plan: **who pays which specific bills (e.g. Person A: mortgage & insurance; Person B: HOA & electricity) and how much each partner deposits into the Joint Account (or transfers to balance)**, matching the target income ratio down to the exact cent.

---

## 2. Scope & File Structure

1. **Allocation Math Engine (`domains/budget/util-allocation`):**
   - `src/app/domains/budget/util-allocation/allocation.types.ts`
   - `src/app/domains/budget/util-allocation/allocate-monthly-obligations/allocate-monthly-obligations.ts`
   - `src/app/domains/budget/util-allocation/allocate-monthly-obligations/allocate-monthly-obligations.spec.ts`

2. **State Integration (`domains/budget/data`):**
   - `src/app/domains/budget/data/budget-allocation/budget-allocation.facade.ts` – combines `BudgetIncomeStore` and `ObligationsStore` Signals via `computed()`, exposing `allocationPlan()` and assignment actions (`pinObligationToMember`, `setObligationAuto`, `setObligationJointAccount`).

3. **UI Components & Budget Page Expansion (`domains/budget`):**
   - `src/app/domains/budget/ui-allocation-board/allocation-board.component.ts` (+ `.html`, `.scss`) – 3-column (Desktop) / stacked-card (Mobile) board:
     1. **Person 1 Pays** (assigned bills + Joint Account deposit + total: `Total = X zł (60%)`).
     2. **Person 2 Pays** (assigned bills + Joint Account deposit + total: `Total = Y zł (40%)`).
     3. **Joint Account – Pool Balance** (`Person 1 deposit + Person 2 deposit = Groceries pool + Joint Account bills`).
   - `src/app/domains/budget/ui-transfer-summary-card/transfer-summary-card.component.ts` – concise plain-language summary (e.g. _"Łukasz pays Mortgage & Insurance and transfers 500,00 zł to the Joint Account. Ania pays HOA & Electricity and transfers 1 700,00 zł to the Joint Account."_).
   - Expand `src/app/domains/budget/feature-overview/budget-overview.page.ts` with these components.

---

## 3. Implementation Details

- **Exact formulas from [`docs/02-data-model-and-algorithms.md`](../02-data-model-and-algorithms.md#32-optimal-cost-allocation-allocatemonthlyobligations):**
  - Respect `payerMode === 'PINNED_MEMBER'` items (pin icon on the bill card).
  - For `payerMode === 'AUTO'` items, find the assignment minimizing any overshoot above target share $T_k$ (so in most cases zero partner-to-partner transfers are needed—Joint Account deposits absorb the difference).
  - Handle **single-partner overload ($D_1 > T_1$)** — e.g. a pinned mortgage of `4 500 zł` when target share is `4 200 zł`:
    - Person 1 Joint Account deposit is `0,00 zł`,
    - Person 2 funds the entire Joint Account and sees a clear **balancing transfer to Person 1 of `300,00 zł`**.
  - Handle households **without a Joint Account ($P\_{\text{joint}} = 0$)**: display the difference between $D_k$ and $T_k$ as a single direct balancing transfer.
- **Live Interactivity:**
  - Clicking _"Reassign to partner"_ on any bill updates `MonthlyObligation` and immediately recalculates Joint Account deposits via Signals.

---

## 4. Acceptance Criteria

- [ ] For the reference case (`9 000 zł` / `6 000 zł`, `7 000 zł` costs: mortgage `3 500`, insurance `200`, HOA `800`, electricity `300`, Joint Account `2 200`), the engine outputs `4 200,00 zł` (60%) and `2 800,00 zł` (40%) with exact Joint Account deposits.
- [ ] Users can manually pin any bill to Person 1, Person 2, or Joint Account, or reset it to `AUTO`.
- [ ] The sum of Person 1 and Person 2 net contributions **always** equals `C_total` to the exact cent.
- [ ] Unit tests cover: standard case, mortgage overload ($D_1 > T_1$), no Joint Account ($P_{\text{joint}} = 0$), odd-cent amounts, and `0 zł` (`SKIPPED_CYCLE`) bills.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
