# Zadanie 10: Backup Local-First (Eksport / Import JSON), Dane Demo i Przygotowanie pod Backend Sync

## 1. Cel Zadania

Zabezpieczenie danych użytkownika w fazie Local-First (zanim powstanie chmurowy backend) poprzez pełny eksport i walidowany, transakcyjny import bazy danych do pliku `.json`, dodanie generatora realistycznych danych demonstracyjnych (do błyskawicznego przetestowania całej aplikacji) oraz panelu ustawień (`/settings`).

---

## 2. Zakres Prac i Struktura Plików

1. **Walidator schematu backupu (`domains/settings/util-backup`):**
   - `src/app/domains/settings/util-backup/backup-schema.types.ts`
   - `src/app/domains/settings/util-backup/backup-validator.utils.ts`
   - `src/app/domains/settings/util-backup/backup-validator.utils.spec.ts`

2. **Repozytorium backupu i generator danych demo (`domains/settings/data`):**
   - `src/app/domains/settings/data/backup.repository.ts` (`abstract class BackupRepository`)
   - `src/app/domains/settings/data/dexie-backup.repository.ts` – zrzuca wszystkie tabele `FinancesDatabase` wraz z metadanymi `{ schemaVersion: 1, exportedAt: ISOString, appVersion, tables: {...} }` oraz wykonuje atomowy import wewnątrz jednej transakcji `db.transaction('rw', db.tables, ...)`.
   - `src/app/domains/settings/data/demo-seed.generator.ts` – generuje kompletny, realistyczny zestaw 3 miesięcy dla 2 osób (przychody `9 000 zł` i `6 000 zł`, kredyt `3 500 zł`, ubezpieczenie `200 zł`, wspólnota `800 zł`, zmienny prąd z fakturami i prognozą, pula na jedzenie `2 200 zł` oraz kilkanaście wydatków i rozliczeń w Tricount).
   - `src/app/domains/settings/data/settings.store.ts`

3. **Komponenty UI i strona ustawień (`domains/settings`):**
   - `src/app/domains/settings/ui-backup-panel/backup-panel.component.ts` – przyciski _"Pobierz kopię zapasową (.json)"_, _"Przywróć dane z pliku (.json)"_ (z dialogiem potwierdzenia nadpisania lokalnej bazy), _"Załaduj dane demonstracyjne"_ oraz _"Wyczyść wszystkie dane lokalne"_.
   - `src/app/domains/settings/ui-system-status-card/system-status-card.component.ts` – status ochrony pamięci `navigator.storage.persist()`, liczba rekordów w bazie, przełącznik motywu kolorystycznego (`Systemowy` / `Jasny` / `Ciemny`) oraz podsumowanie metadanych synchronizacji (`lastUpdatedAt`, gotowość encji UUID pod przyszły Backend Sync).
   - `src/app/domains/settings/feature-settings/settings.page.ts` – główna strona `/settings`.

---

## 3. Szczegóły Implementacyjne

- **Bezpieczeństwo transakcyjne importu:**
  - Przed rozpoczęciem czyszczenia tabel plik JSON jest w całości parsowany i walidowany przez `validateBackupPayload(rawJson)` (sprawdzenie `schemaVersion`, obecności wymaganych tablic, poprawności typów `id: string`, `updatedAt: number` i kwot całkowitych).
  - Jeśli plik jest uszkodzony lub pochodzi z nieznanej wersji, transakcja w ogóle nie startuje, a dotychczasowe dane użytkownika pozostają w 100% nienaruszone.
- **Pobieranie pliku w przeglądarce i w Tauri WebView:**
  - Wykorzystaj standardowy `Blob` (`application/json`) z dynamicznym atrybutem `download="finances-backup-YYYY-MM-DD.json"`, który działa zarówno w przeglądarce/PWA, jak i w WebView aplikacji desktopowej.

---

## 4. Kryteria Akceptacji

- [ ] Eksport generuje czytelny plik `.json` zawierający komplet danych ze wszystkich 9 tabel bazy.
- [ ] Po wyczyszczeniu bazy i zaimportowaniu wcześniej wyeksportowanego pliku `.json` wszystkie salda, proporcje, harmonogramy i wydatki Tricount odtwarzają się identycznie co do grosza.
- [ ] Próba zaimportowania uszkodzonego pliku JSON lub pliku o złej strukturze zostaje odrzucona czytelnym komunikatem błędu bez utraty istniejących danych.
- [ ] Przycisk _"Załaduj dane demonstracyjne"_ wypełnia aplikację realistycznym przykładem 2-osobowego budżetu.

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
