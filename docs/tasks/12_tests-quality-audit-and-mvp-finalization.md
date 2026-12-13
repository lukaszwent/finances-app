# Task 12: Comprehensive Quality Tests, Architecture Audit & MVP Finalization

## 1. Objective

Final end-to-end verification of the MVP before daily household use: complete unit and integration test coverage of financial logic, multi-month lifecycle scenario testing, ESLint Sheriff architecture audit, accessibility (a11y) review, and bundle budget checks.

---

## 2. Scope

1. **Multi-Month Lifecycle Integration Tests (Vitest):**
   - Create an integration test suite simulating 3 consecutive months:
     - **Month 1:** Setup 2 partners (`9 000 zł` and `6 000 zł` -> `60/40`), mortgage `3 500 zł`, insurance `200 zł`, HOA `800 zł`, estimated electricity `300 zł`, Joint Account `2 200 zł`. Verify deposits (`500 zł` and `1 700 zł`), actual electricity invoice (`350 zł`), Tricount delta adjustment, 5 grocery/personal purchases, and partial debt settlement.
     - **Month 2:** Advance month, Person 2 bonus shifting income ratio, update HOA rate for future months (asserting Month 1 remains unchanged), off-cycle electricity month (`0 zł`), full Tricount settlement to `0,00 zł`.
     - **Month 3:** Export full state to JSON backup, clear database, restore from backup, and assert 100% identical calculations.

2. **Architecture & Code Quality Audit:**
   - Confirm zero `index.ts` files in `src/app/domains/` (`find src/app/domains -name "index.ts"` returns empty).
   - Confirm zero usage of `@Input`, `@Output`, `*ngIf`, `*ngFor`, `*ngSwitch`, or `NgModule` across `src/`.
   - Confirm no `ui-*` component injects repositories or state stores.
   - Confirm every repository implements an abstract contract and every persisted entity maintains `id` (UUID) and `updatedAt`.

3. **UX & Documentation Polish:**
   - Update `README.md` with final run/build instructions for Web (`npm start`), macOS Desktop (`npm run tauri:dev` / `npm run tauri:build`), and testing.

---

## 3. Acceptance Criteria

- [ ] All Vitest tests pass (`0 failed`).
- [ ] `npm run lint` passes with `0 errors` and `0 warnings` (including `@softarc/eslint-plugin-sheriff` and `templateAccessibility`).
- [ ] `npm run build` produces the production bundle with Service Worker within `angular.json` bundle budgets.
- [ ] UI works smoothly on both wide macOS desktop windows and narrow mobile viewports (`375px`).

## 4. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
