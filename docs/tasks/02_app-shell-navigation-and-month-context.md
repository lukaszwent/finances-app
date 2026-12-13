# Task 02: App Shell, Mobile-First Navigation & Global Month Context

## 1. Objective

Build the main UI skeleton (**App Shell**) that adapts responsively to a macOS desktop window (sidebar navigation) and a mobile screen (bottom navigation bar + compact header), along with a global Signal-based billing month switcher (`ActiveMonthStore`) and lazy-loaded routing for all application views.

---

## 2. Scope & File Structure

1. **Global Active Month State (`domains/shared/data`):**
   - `src/app/domains/shared/data/active-month/active-month.store.ts` (+ `.spec.ts`) – Signal-based store holding the selected `YearMonth` (defaulting to current month), with `previousMonth()`, `nextMonth()`, `setMonth(ym)`, and `isCurrentMonth = computed(...)`.

2. **Shared Presentational Components (`domains/shared/ui-*` – Dumb Components):**
   - `src/app/domains/shared/ui-month-picker/month-picker.component.ts` (+ `.html`, `.scss`) – `< December 2026 >` switcher with a quick "Today" reset button. Communicates strictly via `input()` and `output()`.
   - `src/app/domains/shared/ui-money-display/money-display.component.ts` – Consistent `PLN` amount display (optional positive/negative/neutral color coding and `~` prefix for estimated amounts).
   - `src/app/domains/shared/ui-shell/app-shell.component.ts` (+ `.html`, `.scss`) – Responsive page layout container:
     - **Desktop (`>= 960px`):** fixed left `mat-sidenav` with app logo, navigation links, and persistent storage status + top toolbar with `app-month-picker`.
     - **Mobile (`< 960px`):** top bar with `app-month-picker` + thumb-friendly bottom navigation bar (`bottom-nav`) with 5 primary sections.

3. **Root Routing & Placeholder Pages:**
   - `src/app/app.routes.ts` – lazy-loaded routes (`loadComponent`):
     - `/dashboard` – Dashboard & Analytics
     - `/budget` – Budget & Cost Allocation (Incomes, Ratios, Obligations)
     - `/schedule` – Payment Schedule ("What, where, and by when")
     - `/tricount` – Shared Expenses & Settlements (Tricount)
     - `/household` – Members, Accounts & Categories
     - `/settings` – Settings & JSON Backup
     - redirect `'' -> '/budget'` (or `/dashboard`).
   - `src/app/app.ts` / `src/app/app.html` – wire `app-shell` and `<router-outlet />`.

---

## 3. Implementation Details

- Use `BreakpointObserver` from `@angular/cdk/layout` converted to a Signal (`toSignal` from `@angular/core/rxjs-interop`) only in the root/container component and pass `isMobile = input.required<boolean>()` into `AppShellComponent` so `ui-shell` remains 100% free of injected services.
- Use built-in control flow (`@if`, `@for (item of navItems(); track item.route)`) in `AppShellComponent`.
- Ensure keyboard accessibility and `aria-label` attributes (verified by `angular.configs.templateAccessibility` in `eslint.config.js`).

---

## 4. Acceptance Criteria

- [ ] Desktop viewports render the sidebar navigation; mobile viewports (`< 960px`) render the bottom navigation bar.
- [ ] Changing the month in the header (`<` / `>`) immediately updates `activeMonth()` in `ActiveMonthStore`.
- [ ] Components under `ui-*` do not use `inject()` and communicate solely via `input()` and `output()`.
- [ ] All routes navigate smoothly without full page reloads.

## 5. Verification Loop

```bash
npm run lint
npx prettier --write .
npm run build
```
