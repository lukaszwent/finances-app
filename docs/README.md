# Project Documentation: Finances App (Couple Household Budget + Tricount)

## 1. Vision & Goal

**Finances App** is a cross-platform **Local-First** application (macOS Desktop, Web/PWA, ready for iOS/Android via Capacitor and future backend sync), designed for **two people sharing a household**.

It unifies four core areas that normally require separate spreadsheets and multiple apps:

1. **Smart Income-Proportional Splitting of Fixed & Variable Costs** – instead of splitting every bank transfer 50/50 or calculating percentages manually in Excel, the app computes each partner's share from their monthly income and **assigns whole specific bills to specific people** (e.g. Person A pays the mortgage and insurance, Person B pays HOA/rent and electricity, and both transfer the remaining amounts to the Joint Account for groceries and everyday purchases).
2. **Flexible Variable Bill Handling (e.g. electricity, gas, utilities)** – supports planning the month with an estimate, a 1- or 2-month billing cycle, or a fixed monthly reserve, then updating the actual amount once the invoice arrives with automatic delta calculation.
3. **Payment Schedule ("Who pays what, how much, where, and by when")** – a clear timeline of expected income dates and bill due dates with target accounts/payment hints and pre-payday cashflow warnings.
4. **Tricount-Style Shared Expense Tracking & Analytics** – quick logging of everyday ad-hoc purchases (who paid, from which account, split mode: 50/50, proportional by income, exact amounts, percentage, or 100% for the other person), live net balance, settlement history, and household spending analytics.

---

## 2. Real-World Case Study

Suppose a household of two people in December (`2026-12`):

### Step 1: Monthly Income & Split Ratio

| Person       | Net Monthly Income | Expected Payday      | Calculated Budget Share |
| :----------- | -----------------: | :------------------- | ----------------------: |
| **Person A** |      `9 000,00 zł` | by the 10th of month |              **60.00%** |
| **Person B** |      `6 000,00 zł` | by the 10th of month |              **40.00%** |
| **Total**    | **`15 000,00 zł`** | —                    |             **100.00%** |

### Step 2: Shared Monthly Costs

| Cost Item       | Type                            |    Monthly Amount | Due Date      | Where / How Paid              |
| :-------------- | :------------------------------ | ----------------: | :------------ | :---------------------------- |
| **Mortgage**    | Fixed (periodically updated)    |     `3 500,00 zł` | 10th of month | Auto-debit from Person A      |
| **Insurance**   | Fixed                           |       `200,00 zł` | 15th of month | Transfer / card by Person A   |
| **HOA / Rent**  | Fixed (periodically updated)    |       `800,00 zł` | 10th of month | Transfer to HOA account       |
| **Electricity** | **Variable** (estimate -> bill) |       `300,00 zł` | 24th of month | Energy provider portal (eBOK) |
| **Food & Home** | Joint Account Pool              |     `2 200,00 zł` | 11th of month | Transfer to Joint Account     |
| **Total Costs** | —                               | **`7 000,00 zł`** | —             | —                             |

### Step 3: Optimal Assignment Result

With a `60% : 40%` ratio on `7 000,00 zł` total costs, the target contributions are:

- **Person A (60%)** should contribute: **`4 200,00 zł`**
- **Person B (40%)** should contribute: **`2 800,00 zł`**

Instead of splitting all 5 bills into two transfers each, the app creates a clean payment plan:

- **Person A pays directly:**
  - Mortgage: `3 500,00 zł` (due Dec 10, auto-debit from Person A's account)
  - Insurance: `200,00 zł` (due Dec 15)
  - **Joint Account deposit:** `500,00 zł` (due Dec 11)
  - _Person A total:_ `3 500 + 200 + 500 = 4 200,00 zł` (**exactly 60%**)
- **Person B pays directly:**
  - HOA / Rent: `800,00 zł` (due Dec 10, HOA account)
  - Electricity (estimate, then actual): `300,00 zł` (due Dec 24, eBOK)
  - **Joint Account deposit:** `1 700,00 zł` (due Dec 11)
  - _Person B total:_ `800 + 300 + 1 700 = 2 800,00 zł` (**exactly 40%**)
- **Joint Account receives:** `500,00 zł + 1 700,00 zł = 2 200,00 zł` for groceries and daily expenses.

> [!TIP]
> What if on December 20 the actual electricity invoice arrives for `350,00 zł` instead of the estimated `300,00 zł` (`+50,00 zł` delta)?
> Person B pays the full `350,00 zł` invoice. Since Person B's share of the extra `50,00 zł` is `20,00 zł` (40%) and Person A's share is `30,00 zł` (60%), the app either adjusts the pending Joint Account deposit or—if Joint Account deposits were already completed—automatically records a `30,00 zł` adjustment in **Tricount** owed by Person A to Person B.

---

## 3. MVP Scope vs Post-MVP

### MVP Scope (`0_feature` – Local-First Desktop & PWA)

- Configuration of 2 household members, payment destinations ("where to pay"), and expense categories.
- Monthly income management for both members with expected paydays and ratio calculation.
- Templates for fixed bills, variable bills (electricity: estimate/invoice, 1- or 2-month cycle, monthly reserve), and Joint Account pools, preserving historical monthly snapshots.
- Interactive cost-allocation engine (automatic optimal assignment + manual member pinning).
- Payment calendar/schedule with due dates, payment hints, `PAID` status tracking, and pre-payday cashflow checks.
- **Tricount** module (ad-hoc expenses from personal or joint accounts, 5 split modes, net debt balance, "Settle up").
- Analytics dashboard (Income vs Costs, Planned vs Actual, breakdown by category and member).
- Full local persistence in **IndexedDB (Dexie.js)** + `.json` database export/import (backup & cross-device transfer).
- Native **macOS desktop app (Tauri v2)** + installable offline **PWA**.

### Post-MVP (`1_cloud_and_mobile`)

- **Backend & Cloud Sync:** authentication for the couple, delta sync based on `UUID` + `updatedAt` + `deletedAt` across devices (e.g. NestJS / Supabase / PostgreSQL).
- **Native Mobile App (iOS / Android):** packaging the same Angular build with **Capacitor** (App Store / TestFlight / APK) and local due-date push notifications.
- **Bank CSV Import & Invoice/Receipt Attachments (PDF/photos).**

---

## 4. Documentation Index

1. [01-architecture-and-stack.md](./01-architecture-and-stack.md) – Tech stack (Angular 22, Signals, Angular Material, Dexie.js), Sheriff barrel-less DDD boundaries, and abstract repository pattern ready for backend sync.
2. [02-data-model-and-algorithms.md](./02-data-model-and-algorithms.md) – Database schema and entities, integer-cent arithmetic, cost-allocation math, variable electricity handling, and Tricount balance engine.
3. [03-macos-desktop-pwa-mobile.md](./03-macos-desktop-pwa-mobile.md) – macOS developer guide: Rust + Tauri v2 setup, `.app`/`.dmg` packaging, offline PWA, and Capacitor mobile path.
4. [MVP Implementation Task Index](./tasks/00_mvp-task-index.md) – Complete numbered task breakdown.
