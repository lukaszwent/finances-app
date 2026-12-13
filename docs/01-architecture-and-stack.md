# 01. Technical Architecture & Stack (Angular 22 + Local-First)

## 1. Technology Choices & Rationale

The project builds on the **Angular 22** foundation using a **Local-First Single Codebase** architecture (one codebase serving Web/PWA, native macOS Desktop, and future mobile targets).

| Layer                        | Technology                                                                       | Rationale                                                                                                                                                                    |
| :--------------------------- | :------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **UI Framework**             | **Angular 22** (Standalone, `ssr: false`)                                        | No `NgModules`, modern `@angular/build:application` builder (esbuild/Vite), fast static builds ideal for PWA, Tauri, and Capacitor.                                          |
| **State & Reactivity**       | **Angular Signals** (`signal`, `computed`, `effect`, `input`, `output`, `model`) | Instant, deterministic recalculation of budget ratios, Joint Account deposits, and Tricount balances without complex RxJS chains in the presentation layer.                  |
| **Templates**                | **Built-in Control Flow** (`@if`, `@for ... track`, `@switch`)                   | Better runtime performance, readability, and full compliance with project ESLint rules.                                                                                      |
| **UI Components & Styling**  | **Angular Material 22** + **SCSS (Mobile-First)**                                | Accessible (a11y) form controls, tables, dialogs, and navigation. Mobile-first styling ensures the same UI works seamlessly on macOS desktop and mobile screens.             |
| **Local-First Database**     | **Dexie.js 4** (IndexedDB)                                                       | Asynchronous, transactional database built into every browser and WebView (macOS WebKit in Tauri, iOS WKWebView, Android WebView). Far larger and safer than `localStorage`. |
| **Architectural Boundaries** | **@softarc/eslint-plugin-sheriff** (`enableBarrelLess: true`)                    | Automatically enforces domain isolation and layer dependency direction during `npm run lint`.                                                                                |
| **Desktop (macOS)**          | **Tauri v2**                                                                     | Packages the static Angular build into a native `.app` / `.dmg` (~10 MB vs ~250 MB in Electron) using macOS system WebKit with native window and filesystem access.          |
| **Offline / Web Install**    | **@angular/service-worker (PWA)**                                                | Pre-configured (`ngsw-config.json`) for offline support and instant home-screen installation before native Capacitor packaging.                                              |
| **Future Mobile**            | **Capacitor** (Post-MVP)                                                         | Wraps the same `dist/finances-app/browser` output into native Xcode (iOS) and Android Studio (Android) projects.                                                             |
| **Unit Testing**             | **Vitest 5**                                                                     | Fast unit tests for integer-cent arithmetic, bill allocation, variable electricity logic, and Tricount balance calculations.                                                 |

---

## 2. Domain Architecture (DDD + Sheriff Barrel-Less)

The codebase is organized by business domains under `src/app/domains/<domain>` and strictly split into 4 layers: `feature-*`, `ui-*`, `data`, `util-*`.

```mermaid
flowchart TD
    subgraph Domain["Business Domain (src/app/domains/budget)"]
        F1["feature-overview"]
        F2["feature-obligations"]
        F3["feature-schedule"]
        UI1["ui-allocation-board"]
        UI2["ui-schedule-timeline"]
        DATA["data (Repositories + Signal Stores)"]
        UTIL["util-allocation (Pure Math)"]
    end

    subgraph Shared["Shared Domain (src/app/domains/shared)"]
        SDATA["data (FinancesDatabase Dexie, Dictionaries, ActiveMonthStore)"]
        SUI["ui-shell, ui-money, ui-month-picker"]
        SUTIL["util-money, util-date"]
    end

    F1 --> UI1
    F1 --> DATA
    F1 --> UTIL
    F3 --> UI2
    F3 --> DATA
    UI1 --> UTIL
    UI1 -.->|"model types only"| DATA
    DATA --> UTIL

    F1 --> SUI
    F1 --> SDATA
    DATA --> SDATA
    UI1 --> SUI
```

### Domain Map

1. **`domains/shared` (`domain:shared`)** – Core shared across all domains:
   - `data`: Dexie instance (`FinancesDatabase`), `BaseEntity` contract (`id`, `createdAt`, `updatedAt`, `deletedAt`), `ActiveMonthStore` (`YYYY-MM`), shared dictionary repositories (`MemberRepository`, `PaymentDestinationRepository`, `CategoryRepository`).
   - `ui-shell`: Responsive app layout (sidebar navigation on macOS Desktop, bottom navigation on mobile screens, month switcher in the header).
   - `ui-common`: Presentational components for amounts, payment statuses, empty states, and confirmation dialogs.
   - `util-money` & `util-date`: Safe integer-cent operations (`MoneyCents`), `PLN` formatting, and `YYYY-MM` month helpers.
2. **`domains/household` (`domain:household`)** – Household Setup:
   - `feature-setup`: Managing two partners (names, colors), payment destinations ("where to pay": personal accounts, Joint Account, external payees like HOA or energy provider), and categories.
   - `feature-onboarding`: First-run setup wizard.
   - `ui-member-card`, `ui-account-form`.
3. **`domains/budget` (`domain:budget`)** – Budget Plan, Ratios, Variable Electricity & Schedule:
   - `data`: `BudgetRepository` (`DexieBudgetRepository`), Signal-based `BudgetStore`.
   - `util-allocation`: Income ratio calculator, optimal obligation-to-member assignment engine + Joint Account deposit calculator, variable-bill delta calculator.
   - `feature-overview`: Main monthly budget split view (Person A & B incomes, ratio slider/bar, assignment board, Joint Account deposits).
   - `feature-obligations`: Managing templates for fixed bills (mortgage, insurance, HOA), variable bills (electricity), and joint pools (groceries).
   - `feature-schedule`: Payment timeline ("What, who, where, and by when"), marking bills as paid, entering actual electricity invoices, and pre-payday cashflow checks.
   - `ui-ratio-card`, `ui-allocation-board`, `ui-obligation-dialog`, `ui-schedule-list`.
4. **`domains/tricount` (`domain:tricount`)** – Shared Expenses & Debt Settlements:
   - `data`: `TricountRepository` (`DexieTricountRepository`), `TricountStore`.
   - `util-balance`: Calculator for 5 split modes (`EQUAL`, `PROPORTIONAL`, `EXACT`, `PERCENTAGE`, `FULL_FOR_MEMBER`), personal & Joint Account payments, and net balance ("Who owes whom").
   - `feature-expenses`: Ad-hoc expense list, quick-add form, balance banner, and "Settle up" flow.
   - `ui-balance-banner`, `ui-expense-dialog`, `ui-expense-item`, `ui-settle-dialog`.
5. **`domains/analytics` (`domain:analytics`)** – Dashboard & Financial Tracking:
   - `data`: `AnalyticsRepository` (`DexieAnalyticsRepository` – read-only projections from `FinancesDatabase`).
   - `util-metrics`: Planned vs Actual aggregations, category breakdown, variable-bill trends (electricity), savings rate.
   - `feature-dashboard`: Household financial overview dashboard.
   - `ui-kpi-cards`, `ui-category-breakdown`, `ui-variable-bill-chart`.
6. **`domains/settings` (`domain:settings`)** – Local-First Backup & System Settings:
   - `data`: `BackupRepository` (`DexieBackupRepository` – full JSON dump and transactional restore).
   - `feature-settings`: `.json` export/import, demo data generator, persistent storage status (`navigator.storage.persist()`), Light/Dark theme switcher.
   - `ui-backup-card`.

---

## 3. Sheriff Dependency Rules (`sheriff.config.ts`)

The project enforces **Barrel-Less mode (`enableBarrelLess: true`)**:

1. **No `index.ts` files:** All imports point directly to the target file (e.g. `../data/budget.repository`).
2. **Encapsulation via `internal/`:** Module-private helpers live under `<module>/internal/...` and cannot be imported from outside that module.
3. **Domain Isolation:** `budget` **never** imports from `tricount`, `analytics`, or `household`. Cross-domain communication goes exclusively through `domains/shared/data`.

---

## 4. Local-First Data Pattern & Backend Readiness

Components (`feature-*`, `ui-*`) and state services **must never call `Dexie` or `localStorage` directly**.

All data access goes through **abstract Angular DI repositories**:

```typescript
// src/app/domains/tricount/data/tricount.repository.ts
export abstract class TricountRepository {
  abstract getExpensesByMonth(yearMonth: YearMonth): Promise<SharedExpense[]>;
  abstract saveExpense(expense: SharedExpense): Promise<void>;
  abstract softDeleteExpense(id: string, deletedAt: number): Promise<void>;
}
```

In the MVP, `app.config.ts` (or domain providers) binds the local implementation:

```typescript
{ provide: TricountRepository, useClass: DexieTricountRepository }
```

### Why This Pattern Simplifies Future Backend & Mobile Integration

1. **UUID Identifiers (`crypto.randomUUID()`):** Records created offline on macOS and later on mobile never collide on primary keys (`id`), unlike `autoIncrement` (`1, 2, 3...`).
2. **Timestamps `updatedAt: number` and `deletedAt: number | null`:** Soft deletes and millisecond UTC timestamps (`Date.now()`) allow a future sync engine to push only records where `updatedAt > lastSyncedAt` (Delta Sync / Last-Write-Wins).
3. **Zero UI Changes for Backend Sync:** Adding an API only requires implementing `HttpTricountRepository` or `SyncingDexieTricountRepository` and swapping the DI provider.

---

## 5. Coding Standards & Mandatory Verification Loop

- **Components:** Standalone by default (Angular 22), `OnPush` default, Signal-based communication (`input()`, `output()`, `model()`).
- **`ui-*` (Dumb) Components:** Pure presentational components — **strictly no service or repository injection (`inject()`)**.
- **Verification Loop:**
  1. `npm run lint` – Angular, TypeScript, and Sheriff boundary checks.
  2. `npx prettier --write .` – Consistent formatting across `.ts`, `.html`, `.scss`, `.md`.
  3. `npm run build` – Production compilation and bundle budget checks.
  4. `npm test -- --watch=false` (Vitest) – Unit tests for financial logic and services.
