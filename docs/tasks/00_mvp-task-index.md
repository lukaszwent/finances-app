# MVP Implementation Task Index (`0_feature`)

This directory contains the complete, numbered implementation plan for **Finances App** (Local-First macOS Desktop + PWA MVP, with architecture ready for Mobile and Backend Sync).

Each task is designed as a self-contained, verifiable increment compliant with [GEMINI.MD](../../GEMINI.MD) and the documentation in [`/docs`](../README.md).

---

## Execution Order & Dependencies

```mermaid
flowchart TD
    T01["01. Sheriff Architecture, Dexie.js & Money Utils"] --> T02["02. App Shell, Mobile-First Navigation & Month Context"]
    T02 --> T03["03. Household: 2 Members, Accounts, Categories & Onboarding"]
    T03 --> T04["04. Budget: Dual Incomes, Paydays & Ratio Calculator"]
    T03 --> T05["05. Budget: Fixed Bills, Joint Pools & Variable Electricity Templates"]
    T04 --> T06["06. Optimal Cost Allocation & Joint Account Deposit Engine"]
    T05 --> T06
    T06 --> T07["07. Payment Schedule ('What, Who, Where & By When') + Cashflow"]
    T04 --> T08["08. Tricount Module: Shared Expenses, 5 Split Modes & Settlements"]
    T07 --> T09["09. Dashboard & Analytics: Financial Tracking, Planned vs Actual"]
    T08 --> T09
    T09 --> T10["10. Local-First Backup: JSON Export/Import, Demo Data & Sync Readiness"]
    T10 --> T11["11. macOS Desktop (Tauri v2), Offline PWA & Mobile Readiness"]
    T11 --> T12["12. E2E/Unit Tests, Architecture Audit & MVP Finalization"]
    T12 --> T13["13. Library Simplifications & Dexie Hooks"]
```

---

## Task List

|   No   | Task File                                                                                                                        | Primary Domain        | Summary                                                                                                                                                                 |
| :----: | :------------------------------------------------------------------------------------------------------------------------------- | :-------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **01** | ~~01_sheriff-architecture-and-dexie.md~~ _(completed)_                                                                           | `shared`              | Sheriff rules, Angular Material setup, `FinancesDatabase` (Dexie.js), UUID + `updatedAt` contracts, integer-cent `util-money` and `util-date` helpers.                  |
| **02** | [02_app-shell-navigation-and-month-context.md](./02_app-shell-navigation-and-month-context.md)                                   | `shared`              | Responsive app shell (Desktop Sidebar / Mobile Bottom Nav), global Signal-based `ActiveMonthStore` (`YYYY-MM`), lazy-loaded domain routing.                             |
| **03** | [03_household-domain-members-accounts-categories-onboarding.md](./03_household-domain-members-accounts-categories-onboarding.md) | `household`, `shared` | 2-partner setup, personal accounts, Joint Account & external payees ("where to pay"), expense categories, and onboarding wizard.                                        |
| **04** | [04_budget-incomes-and-ratio-calculator.md](./04_budget-incomes-and-ratio-calculator.md)                                         | `budget`              | Monthly incomes for both partners with paydays, bonuses/adjustments, income-based ratio calculation (e.g. `60% / 40%`), and custom ratio override.                      |
| **05** | [05_budget-fixed-pool-and-variable-electricity-templates.md](./05_budget-fixed-pool-and-variable-electricity-templates.md)       | `budget`              | Templates for fixed bills (mortgage, insurance, HOA), joint pools, and 3 variable-bill strategies (electricity: estimate -> invoice, 1/2-month cycle, monthly reserve). |
| **06** | [06_optimal-cost-allocation-engine.md](./06_optimal-cost-allocation-engine.md)                                                   | `budget`              | Optimal algorithm assigning who pays which bills and computing exact Joint Account deposits / balancing transfers + interactive allocation board.                       |
| **07** | [07_payment-schedule-due-dates-and-cashflow.md](./07_payment-schedule-due-dates-and-cashflow.md)                                 | `budget`              | Monthly timeline and checklist ("Who, how much, where, and by when"), `PAID` tracking, actual electricity invoice delta adjustment, and pre-payday cashflow warnings.   |
| **08** | [08_tricount-shared-expenses-and-debt-balance.md](./08_tricount-shared-expenses-and-debt-balance.md)                             | `tricount`            | Ad-hoc expenses from personal or Joint Account, 5 split modes (50/50, proportional, exact, %, 100%), net debt balance calculator, and "Settle up".                      |
| **09** | [09_financial-tracking-dashboard-and-analytics.md](./09_financial-tracking-dashboard-and-analytics.md)                           | `analytics`           | Main financial dashboard: Income vs Costs, Planned vs Actual, category and member breakdowns, variable bill (electricity) trends.                                       |
| **10** | [10_backup-json-export-import-and-sync-readiness.md](./10_backup-json-export-import-and-sync-readiness.md)                       | `settings`            | Full IndexedDB `.json` export and transactional import, demo data generator, theme settings, and `storage.persist()` status.                                            |
| **11** | [11_macos-desktop-tauri-and-pwa.md](./11_macos-desktop-tauri-and-pwa.md)                                                         | Infrastructure        | Rust + Tauri v2 setup on macOS, `src-tauri` configuration, native `.app`/`.dmg` build, offline PWA polish, and Capacitor readiness.                                     |
| **12** | [12_tests-quality-audit-and-mvp-finalization.md](./12_tests-quality-audit-and-mvp-finalization.md)                               | Whole Project         | Comprehensive Vitest integration suite for edge cases, accessibility audit, bundle optimization, and final Sheriff architecture audit.                                  |
| **13** | [13_library-simplifications-and-dexie-hooks.md](./13_library-simplifications-and-dexie-hooks.md)                                 | `shared`              | Dexie `creating`/`updating` hooks in `FinancesDatabase`, `big.js` in `util-money`, `date-fns` in `util-date`, and optional `zod` JSON backup validation.                |

---

## Global Definition of Done (Mandatory for EVERY Task)

1. **Architecture & Code:**
   - Strictly **Standalone Components** (`OnPush` default in Angular 22).
   - State and component communication exclusively via **Angular Signals** (`signal`, `computed`, `effect`, `input`, `output`, `model`).
   - Built-in template control flow only (`@if`, `@for ... track`, `@switch`).
   - No `index.ts` files (**Barrel-Less**), no direct `Dexie` or `localStorage` calls in components, no service injection in `ui-*` components.
   - Every entity uses `crypto.randomUUID()` and maintains `createdAt`, `updatedAt`, and `deletedAt`.
2. **Verification Loop (0 errors):**
   - `npm run lint`
   - `npx prettier --write .`
   - `npm run build`
   - `npm test -- --watch=false`
