# Zadanie 13: Uproszczenia Biblioteczne i Hooki Dexie.js

## 1. Cel Zadania

Ograniczenie ilości ręcznie utrzymywanego kodu narzędziowego i eliminacja potencjalnych przypadków brzegowych poprzez wdrożenie sprawdzonych, lekkich bibliotek (`big.js`, `date-fns`, `zod`) oraz wbudowanych mechanizmów **Dexie.js** (`creating` / `updating` hooks) na bazie wcześniejszych zadań MVP.

---

## 2. Zakres Prac

1. **Hooki metadanych w `FinancesDatabase` (`shared/data/finances-db`):**
   - Zarejestrowanie hooków `creating` i `updating` na wszystkich 9 tabelach w `FinancesDatabase`:
     - `creating`: automatyczne uzupełnienie `id` (`crypto.randomUUID()`), `createdAt`, `updatedAt` oraz `deletedAt: null`, jeśli nie zostały jawnie przekazane (ważne dla zachowania oryginalnych metadanych przy imporcie backupu JSON).
     - `updating`: automatyczna aktualizacja pola `updatedAt` przy każdej modyfikacji rekordu.
   - Zachowanie `createEntityMeta()` jako jawnego helpera tam, gdzie encja jest tworzona w pamięci przed zapisem.

2. **`big.js` w `util-money`:**
   - Zastąpienie mnożenia/dzielenia zmiennoprzecinkowego w `plnToCents` i `centsToPlnNumber` bezpieczną arytmetyką dziesiętną `big.js` (przy zachowaniu prostego typu `MoneyCents = number` w całej aplikacji).
   - **Uwaga architektoniczna:** `allocateByWeights` pozostaje własną implementacją metody największych reszt (bez `dinero.js` v2), aby zachować deterministyczne rozstrzyganie remisów `0.5` na korzyść osoby o wyższej wadze zgodnie z `docs/02-model-danych-i-algorytmy.md`.

3. **`date-fns` w `util-date`:**
   - Uproszczenie `shiftYearMonth`, `formatYearMonthLabel` (z `date-fns/locale/pl`) oraz `clampDayToMonth` przy użyciu tree-shakeable funkcji z `date-fns` (`addMonths`, `format`, `getDaysInMonth`, `parseISO`, `setDate`).
   - Usunięcie zbędnego ręcznego parsera z `internal/year-month-parser.ts`, jeśli `date-fns` pokryje wszystkie przypadki brzegowe z istniejących testów.

4. **`zod` dla walidacji importu/eksportu JSON (opcjonalnie / integracja z Zadaniem 10):**
   - Zdefiniowanie schematów `zod` dla struktury pliku backupu JSON oraz formularzy wrażliwych na format danych wejściowych.

---

## 3. Kryteria Akceptacji

- [ ] Wszystkie istniejące testy w `util-money`, `util-date` i `shared/data` przechodzą bez regresji po refaktoryzacji.
- [ ] Dodane testy jednostkowe potwierdzają działanie hooków `creating` / `updating` w `FinancesDatabase` (zarówno auto-generowanie, jak i zachowanie jawnie podanych metadanych).
- [ ] Reguły `sheriff.config.ts`, `npm run lint`, Prettier oraz budżety rozmiaru bundla w `angular.json` przechodzą bez błędów.

## 4. Pętla Weryfikacji

```bash
npm test -- --watch=false
npm run lint
npx prettier --write .
npm run build
```
