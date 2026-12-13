# Task 05: Budget – Templates for Fixed Bills, Joint Pools & Variable Electricity

## 1. Objective

Enable defining and updating all household budget obligations:

- **Fixed bills** (e.g. mortgage, insurance, HOA, internet),
- **Joint Account pools** (e.g. groceries and household supplies),
- **Variable bills (especially electricity and metered utilities)** with flexible planning strategies and billing cycles, generating isolated monthly obligation snapshots (`monthlyObligations`).

---

## 2. Scope & File Structure

1. **Models & Budget Repository Expansion (`domains/budget/data`):**
   - `src/app/domains/budget/data/obligation-template.model.ts`
   - `src/app/domains/budget/data/monthly-obligation.model.ts`
   - Extend `BudgetRepository` and `DexieBudgetRepository` with CRUD operations for `obligationTemplates` and `monthlyObligations`.
   - `src/app/domains/budget/data/obligations/obligations.store.ts` – template management and monthly plan materialization.

2. **Pure Month Generation & Variable Bill Estimation (`domains/budget/util-obligations`):**
   - `src/app/domains/budget/util-obligations/generate-month-obligations/...`
   - `src/app/domains/budget/util-obligations/estimate-variable-bill/...` (with `.spec.ts`)

3. **UI Components & Management View (`domains/budget`):**
   - `src/app/domains/budget/ui-obligation-form-dialog/obligation-form-dialog.component.ts` – add/edit obligation form:
     - Name, Category, Kind (`Fixed Bill`, `Variable Bill`, `Joint Pool`).
     - Base/estimated amount, Due day (`1..31`), Payment destination ("Where to pay").
     - Payer assignment mode: `Auto (optimal split)`, `Pinned to Person 1/2` (e.g. mortgage from Person 1's account), `Paid from Joint Account`.
     - `VARIABLE_BILL` options: billing cycle (`Monthly`, `Bimonthly`, `Quarterly`, `Irregular`) and strategy (`Estimate -> actual invoice`, `Invoice only`, `Monthly Joint Account reserve`).
   - `src/app/domains/budget/ui-obligation-template-list/obligation-template-list.component.ts`
   - `src/app/domains/budget/feature-obligations/obligations-manage.page.ts`

---

## 3. Implementation Details

- **Variable Bill Estimation:**
  1. `'ESTIMATE_THEN_ACTUAL'`: checks up to the last 3 confirmed bills (`amountStatus === 'CONFIRMED'`) for the `templateId`. If found, proposes their rounded arithmetic mean as `plannedAmountCents` with status `'ESTIMATED'`; otherwise falls back to `defaultAmountCents`.
  2. `'INVOICE_ONLY'` with `'BIMONTHLY'` cycle: in off-cycle months creates a `'SKIPPED_CYCLE'` item (`0 zł`, with one-click manual activation if an invoice arrives early).
  3. `'MONTHLY_RESERVE'`: creates a fixed monthly reserve item directed to the Joint Account (`defaultAmountCents`) to smooth out variable electricity spikes.
- **Safe Rate Updates Over Time:**
  - When updating a recurring bill amount (e.g. HOA fee increase or mortgage rate change), prompt the user:
    - _"Apply to current month only (`YYYY-MM`)"_ (updates only `MonthlyObligation`), or
    - _"Apply to current month and update template for future months"_ (updates current `MonthlyObligation` and `ObligationTemplate.defaultAmountCents`, **leaving past months untouched**).

---

## 4. Acceptance Criteria

- [ ] Users can define a full obligation set: Mortgage, Insurance, HOA, Electricity (variable), and Food (Joint Account pool).
- [ ] Every obligation has a due day (`dueDayOfMonth`) and payment destination (`paymentDestinationId`).
- [ ] Changing an amount in the current month never overwrites historical months.
- [ ] Vitest unit tests verify all 3 variable-bill strategies and monthly snapshot generation.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
