# Task 09: Financial Tracking – Monthly Dashboard & Analytics

## 1. Objective

Build the cross-cutting financial dashboard and analytics module (`/dashboard`, `analytics` domain), combining fixed/variable budget obligations with ad-hoc Tricount spending.

The couple can see in one view: total monthly income, fixed/variable bills (mortgage, HOA, electricity), grocery and everyday spending, Joint Account pool utilization, category breakdown, and multi-month electricity trends.

---

## 2. Scope & File Structure

1. **Projection Models & Read-Only Repository (`domains/analytics/data`):**
   - `src/app/domains/analytics/data/monthly-financial-snapshot.model.ts`
   - `src/app/domains/analytics/data/analytics.repository.ts` (`abstract class AnalyticsRepository`)
   - `src/app/domains/analytics/data/dexie-analytics/dexie-analytics.repository.ts` – executes optimized read-only queries on `FinancesDatabase` (`domains/shared/data`) without importing from `domains/budget` or `domains/tricount` (100% Sheriff-compliant).
   - `src/app/domains/analytics/data/analytics/analytics.store.ts`

2. **Pure Financial Metric Aggregations (`domains/analytics/util-metrics`):**
   - `src/app/domains/analytics/util-metrics/calculate-financial-metrics/calculate-financial-metrics.ts`
   - `src/app/domains/analytics/util-metrics/calculate-financial-metrics/calculate-financial-metrics.spec.ts`

3. **Visualization Components (pure SVG / CSS + Angular Material – no heavy charting libraries to stay within bundle budgets):**
   - `src/app/domains/analytics/ui-kpi-summary/kpi-summary.component.ts` – 4 main KPI cards:
     1. **Total Household Income** (plus Person 1 / Person 2 breakdown),
     2. **Budgeted Costs & Bills** (paid vs remaining this month),
     3. **Everyday Spending & Joint Account Utilization** (e.g. spent `1 640 zł` of `2 200 zł` food pool – `75%` progress bar),
     4. **Net Free Cash / Savings** (remaining after all obligations and purchases + savings rate `%`).
   - `src/app/domains/analytics/ui-category-breakdown/category-breakdown.component.ts` – responsive SVG bar/donut chart showing category share in monthly costs.
   - `src/app/domains/analytics/ui-variable-bills-trend/variable-bills-trend.component.ts` – bar chart of variable bill history (e.g. **Electricity** over the last 6–12 months with average line).
   - `src/app/domains/analytics/ui-upcoming-deadlines-widget/upcoming-deadlines-widget.component.ts` – next 3 unpaid deadlines this month + current Tricount balance with `routerLink` shortcuts to `/schedule` and `/tricount`.
   - `src/app/domains/analytics/feature-dashboard/dashboard.page.ts` – main `/dashboard` page.

---

## 3. Implementation Details

- **Avoiding Double-Counting of the Joint Account (critical accounting rule):**
  - The budget plans e.g. `2 200 zł` for the Joint Account pool (`JOINT_POOL`), while during the month receipts paid from `JOINT_ACCOUNT` are logged in Tricount (e.g. Lidl `240 zł`, Biedronka `180 zł`).
  - `calculate-financial-metrics.ts` must distinguish between:
    - **Planned budget commitment** (includes the full planned `2 200 zł` pool),
    - **Actual consumption by category** (sums actual receipts from `JOINT_ACCOUNT` + personal `MEMBER_PERSONAL` expenses + `FIXED_BILL`/`VARIABLE_BILL` obligations, and reports the unspent Joint Account pool remaining).
  - Add a dedicated unit test for this in `calculate-financial-metrics.spec.ts`.

---

## 4. Acceptance Criteria

- [ ] Dashboard accurately aggregates incomes, fixed/variable bills, and Tricount expenses for the active month.
- [ ] Joint Account deposits and Joint Account receipts are never double-counted.
- [ ] Variable bill trend chart shows month-over-month changes (e.g. electricity).
- [ ] SVG charts are responsive (readable on 375px mobile and macOS desktop) and stay within the `500kB` initial bundle warning budget in `angular.json`.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
