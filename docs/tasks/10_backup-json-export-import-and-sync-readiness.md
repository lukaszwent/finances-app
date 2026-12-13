# Task 10: Local-First Backup (JSON Export / Import), Demo Data & Backend Sync Readiness

## 1. Objective

Safeguard user data in the Local-First phase (before cloud sync exists) with full `.json` export and validated transactional import, a realistic demo data generator for quick testing, and a `/settings` page.

---

## 2. Scope & File Structure

1. **Backup Schema Validator (`domains/settings/util-backup`):**
   - `src/app/domains/settings/util-backup/backup-schema.types.ts`
   - `src/app/domains/settings/util-backup/validate-backup-payload/validate-backup-payload.ts`
   - `src/app/domains/settings/util-backup/validate-backup-payload/validate-backup-payload.spec.ts`

2. **Backup Repository & Demo Seed Generator (`domains/settings/data`):**
   - `src/app/domains/settings/data/backup.repository.ts` (`abstract class BackupRepository`)
   - `src/app/domains/settings/data/dexie-backup/dexie-backup.repository.ts` – dumps all `FinancesDatabase` tables with `{ schemaVersion: 1, exportedAt: ISOString, appVersion, tables: {...} }` and performs atomic restore inside a single `db.transaction('rw', db.tables, ...)`.
   - `src/app/domains/settings/data/demo-seed/demo-seed.generator.ts` – generates a realistic 3-month dataset for 2 partners (`9 000 zł` & `6 000 zł` incomes, `3 500 zł` mortgage, `200 zł` insurance, `800 zł` HOA, variable electricity with estimates/invoices, `2 200 zł` food pool, and Tricount expenses/settlements).
   - `src/app/domains/settings/data/settings/settings.store.ts`

3. **UI & Settings Page (`domains/settings`):**
   - `src/app/domains/settings/ui-backup-panel/backup-panel.component.ts` – actions: _"Download Backup (.json)"_, _"Restore from File (.json)"_ (with overwrite confirmation dialog), _"Load Demo Data"_, and _"Clear All Local Data"_.
   - `src/app/domains/settings/ui-system-status-card/system-status-card.component.ts` – `navigator.storage.persist()` status, database record counts, theme switcher (`System` / `Light` / `Dark`), and sync-readiness summary (`lastUpdatedAt`, UUID entities ready for backend sync).
   - `src/app/domains/settings/feature-settings/settings.page.ts` – main `/settings` page.

---

## 3. Implementation Details

- **Transactional Import Safety:**
  - Before clearing any tables, the JSON payload is parsed and validated by `validateBackupPayload(rawJson)` (checks `schemaVersion`, required tables, `id: string`, `updatedAt: number`, and integer cent amounts).
  - If the file is corrupted or has an unknown version, the transaction never starts and existing data remains 100% intact.
- **File Download in Browser & Tauri WebView:**
  - Use a standard `Blob` (`application/json`) with `download="finances-backup-YYYY-MM-DD.json"`.

---

## 4. Acceptance Criteria

- [ ] Export produces a readable `.json` file containing all 9 database tables.
- [ ] Clearing the database and importing an exported `.json` file restores all balances, ratios, schedules, and Tricount expenses down to the exact cent.
- [ ] Corrupted or invalid JSON files are rejected with a clear error message without losing existing data.
- [ ] _"Load Demo Data"_ populates the app with a realistic 2-person budget.

## 5. Verification Loop

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
