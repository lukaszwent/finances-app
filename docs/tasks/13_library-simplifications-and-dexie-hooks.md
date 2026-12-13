# Task 13: Library Simplifications & Dexie Hooks

## 1. Objective

Reduce custom utility code and eliminate potential edge cases by adopting lightweight, proven libraries (`big.js`, `date-fns`, `zod`) and built-in **Dexie.js** hooks (`creating` / `updating`) on top of the completed MVP tasks.

---

## 2. Scope

1. **Metadata Hooks in `FinancesDatabase` (`shared/data/finances-db`):**
   - Register `creating` and `updating` hooks across all 9 tables in `FinancesDatabase`:
     - `creating`: auto-populate `id` (`crypto.randomUUID()`), `createdAt`, `updatedAt`, and `deletedAt: null` when not explicitly provided (preserving original metadata during JSON backup imports).
     - `updating`: automatically refresh `updatedAt` on every record modification.
   - Keep `createEntityMeta()` as an explicit helper when entities are constructed in memory before persistence.

2. **`big.js` in `util-money`:**
   - Replace floating-point multiplication/division in `plnToCents` and `centsToPlnNumber` with exact decimal arithmetic from `big.js` (while keeping `MoneyCents = number` across the app).
   - **Architectural Note:** Keep the custom Largest Remainder implementation in `allocateByWeights` (instead of `dinero.js` v2) to preserve the deterministic `0.5` tie-breaking rule toward the higher-weight partner defined in `docs/02-data-model-and-algorithms.md`.

3. **`date-fns` in `util-date`:**
   - Simplify `shiftYearMonth`, `formatYearMonthLabel` (with `date-fns/locale/pl`), and `clampDayToMonth` using tree-shakeable `date-fns` functions (`addMonths`, `format`, `getDaysInMonth`, `parseISO`, `setDate`).
   - Remove `internal/year-month-parser.ts` if `date-fns` covers all existing edge-case tests.

4. **`zod` for JSON Backup Validation (optional / integration with Task 10):**
   - Define `zod` schemas for JSON backup payload validation and strict input parsing.

---

## 3. Acceptance Criteria

- [ ] All existing tests in `util-money`, `util-date`, and `shared/data` pass without regressions.
- [ ] Unit tests verify `creating` / `updating` hooks in `FinancesDatabase` (both auto-generation and preserving explicitly provided metadata).
- [ ] `sheriff.config.ts`, `npm run lint`, Prettier, and `angular.json` bundle budgets pass with zero errors.

## 4. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
