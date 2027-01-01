# Task 10: Local-First Backup (JSON Export / Import), Demo Data & Backend Sync Readiness

## 1. Objective

Safeguard user data in the Local-First phase (before cloud sync exists) with full `.json` export and validated transactional import (available both in `/settings` and directly from `/onboarding` on an empty database), a realistic demo data generator for quick testing, and a `/settings` page.

---

## 2. Scope & File Structure

1. **Shared Backup Schema Validator (`domains/shared/util-backup`):**
   - Placed in `domains/shared` (instead of `domains/settings`) so both `domains/settings` and `domains/household/feature-onboarding` can reuse it without violating Sheriff domain isolation rules.
   - `src/app/domains/shared/util-backup/backup-schema.types.ts`
   - `src/app/domains/shared/util-backup/validate-backup-payload/validate-backup-payload.ts`
   - `src/app/domains/shared/util-backup/validate-backup-payload/validate-backup-payload.spec.ts`

2. **Shared Backup Repository & Settings Data (`domains/shared/data`, `domains/settings/data`):**
   - `src/app/domains/shared/data/backup.repository.ts` (`abstract class BackupRepository`)
   - `src/app/domains/shared/data/dexie-backup/dexie-backup.repository.ts` – dumps all `FinancesDatabase` tables with `{ schemaVersion: 1, exportedAt: ISOString, appVersion, tables: {...} }` and performs atomic restore inside a single `db.transaction('rw', db.tables, ...)`.
   - `src/app/domains/settings/data/demo-seed/demo-seed.generator.ts` – generates a realistic 3-month dataset for 2 partners (`9 000 zł` & `6 000 zł` incomes, `3 500 zł` mortgage, `200 zł` insurance, `800 zł` HOA, variable electricity with estimates/invoices, `2 200 zł` food pool, and Tricount expenses/settlements).
   - `src/app/domains/settings/data/settings/settings.store.ts`

3. **UI, Settings Page & Onboarding Restore (`domains/settings`, `domains/household`):**
   - `src/app/domains/settings/ui-backup-panel/backup-panel.component.ts` – actions: _"Download Backup (.json)"_, _"Restore from File (.json)"_ (with overwrite confirmation dialog), _"Load Demo Data"_, and _"Clear All Local Data"_.
   - `src/app/domains/settings/ui-system-status-card/system-status-card.component.ts` – `navigator.storage.persist()` status, database record counts, theme switcher (`System` / `Light` / `Dark`), and sync-readiness summary (`lastUpdatedAt`, UUID entities ready for backend sync).
   - `src/app/domains/settings/feature-settings/settings.page.ts` – main `/settings` page (protected by `householdConfiguredGuard`).
   - `src/app/domains/household/feature-onboarding/onboarding-wizard-page/onboarding-wizard-page.component.ts` – replace the disabled placeholder button (`data-testid="onboarding-restore-backup"`) added in Phase 03 with a working JSON backup file picker that restores via `BackupRepository`, reloads `HouseholdDirectoryStore`, and navigates to `/budget` (or `/dashboard`) once configured.

---

## 3. Implementation Details

- **Transactional Import Safety:**
  - Before clearing any tables, the JSON payload is parsed and validated by `validateBackupPayload(rawJson)` (checks `schemaVersion`, required tables, `id: string`, `updatedAt: number`, and integer cent amounts).
  - If the file is corrupted or has an unknown version, the transaction never starts and existing data remains 100% intact.
- **Onboarding Restore Flow:**
  - Because `/settings` is guarded by `householdConfiguredGuard` on an empty database, first-run users restore their `.json` backup directly from the button on `/onboarding`.
  - After transactional restore succeeds, call `HouseholdDirectoryStore.reload()` so `isConfigured()` flips to `true` before navigating into the app.
- **File Download in Browser & Tauri WebView:**
  - Use a standard `Blob` (`application/json`) with `download="finances-backup-YYYY-MM-DD.json"`.

---

## 4. Acceptance Criteria

- [ ] Export produces a readable `.json` file containing all 9 database tables.
- [ ] Clearing the database and importing an exported `.json` file (either from `/onboarding` or `/settings`) restores all balances, ratios, schedules, and Tricount expenses down to the exact cent.
- [ ] The backup restore button on `/onboarding` (`onboarding-restore-backup`) restores a valid `.json` backup, reloads `HouseholdDirectoryStore`, and navigates into the configured app without completing the wizard manually.
- [ ] Corrupted or invalid JSON files are rejected with a clear error message without losing existing data.
- [ ] _"Load Demo Data"_ populates the app with a realistic 2-person budget.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
