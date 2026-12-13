# Task 07: Payment Schedule ("What, Who, Where & By When"), Variable Electricity Settlement & Cashflow Check

## 1. Objective

Build the operational monthly view (`/schedule`) answering the couple's daily question: **who must pay what, how much, to which account ("where"), and by when this month**, including:

- marking bills and Joint Account deposits as paid (`PAID`),
- entering actual amounts for variable bills once invoices arrive (e.g. **electricity**),
- pre-payday liquidity analysis (**Cashflow Check** – warning when a due date falls before a partner's payday).

---

## 2. Scope & File Structure

1. **Timeline & Cashflow Logic (`domains/budget/util-schedule`):**
   - `src/app/domains/budget/util-schedule/build-schedule-timeline/...`
   - `src/app/domains/budget/util-schedule/analyze-pre-payday-buffer/...` (with `.spec.ts`)

2. **Variable Bill Adjustment Port (`domains/shared/data`):**
   - `src/app/domains/shared/data/variable-bill-adjustment.port.ts` (`abstract class VariableBillAdjustmentPort`) – clean contract allowing Task 08 to record an electricity invoice delta in Tricount without breaking Sheriff isolation (`domain:budget` never imports `domain:tricount`).

3. **UI & Smart Components (`domains/budget`):**
   - `src/app/domains/budget/ui-schedule-filters/schedule-filters.component.ts` – filter controls: `All`, `Person 1 Only`, `Person 2 Only`, `Pending`, `Paid`.
   - `src/app/domains/budget/ui-schedule-timeline/schedule-timeline.component.ts` – chronological list of monthly events (`1..31`) combining:
     - expected salary inflows (green markers),
     - direct bills (mortgage, insurance, HOA, electricity) showing **who pays**, **where to pay** (account/payee name + hint), and **days remaining** (or overdue highlight),
     - calculated Joint Account deposits for both partners.
   - `src/app/domains/budget/ui-confirm-variable-bill-dialog/confirm-variable-bill-dialog.component.ts` – dialog for variable bills (e.g. _"Electricity invoice arrived"_):
     - shows estimated amount (e.g. `~300,00 zł`), lets the user enter the actual invoice amount (e.g. `350,00 zł`), payment date, and note (invoice number),
     - offers two ways to settle the delta (`+50,00 zł`):
       1. _Recalculate pending Joint Account deposits_ (recommended before Joint Account transfers are made), or
       2. _Add proportional adjustment to Tricount balance_ (recommended if Joint Account transfers already went out).
   - `src/app/domains/budget/ui-cashflow-alert/cashflow-alert.component.ts` – banner showing required cash buffer before payday.
   - `src/app/domains/budget/feature-schedule/payment-schedule.page.ts` – main `/schedule` page.

---

## 3. Implementation Details

- **Liquidity Analyzer (`analyzePrePaydayBuffer`):**
  - For each partner, compares their primary income day (`min(expectedDayOfMonth)`) with assigned bill due dates (`dueDay < incomeDay`).
  - If obligations fall due before payday (e.g. HOA due on the `5th`, salary arrives on the `10th`), returns a warning with the exact required starting balance on the 1st of the month.
- **Monthly Progress:**
  - Display a payment progress bar (e.g. `Paid 4 of 6 obligations (5 900,00 zł / 7 000,00 zł)`).

---

## 4. Acceptance Criteria

- [ ] Every schedule item clearly displays 4 facts: **What** (name), **Who** (assigned partner), **Where** (destination/payee + hint), and **By when** (date + status badge `Upcoming` / `Today` / `Overdue` / `Paid`).
- [ ] Payments and income receipts can be toggled as completed/pending in one click.
- [ ] Entering an actual electricity invoice updates status from `ESTIMATED` (`~`) to `CONFIRMED` and updates the budget plan (or invokes the adjustment port).
- [ ] Vitest unit tests verify pre-payday liquidity gap detection (`analyze-pre-payday-buffer.spec.ts`).

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
