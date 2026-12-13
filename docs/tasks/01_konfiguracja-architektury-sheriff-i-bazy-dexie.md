# Zadanie 01: Konfiguracja Architektury Sheriff, Bazy Dexie.js i Narzędzi Pieniężnych

## 1. Cel Zadania

Przygotowanie fundamentu technicznego aplikacji: uporządkowanie konfiguracji startowej Angulara, zweryfikowanie reguł granic architektonicznych `@softarc/eslint-plugin-sheriff`, konfiguracja stylów Angular Material (mobile-first), utworzenie instancji bazy danych **Dexie.js** ze wszystkimi tabelami IndexedDB oraz implementacja czystych funkcji operacji na groszach (`util-money`) i okresach miesięcznych (`util-date`).

---

## 2. Zakres Prac i Struktura Plików

1. **Porządki w konfiguracji startowej:**
   - `src/app/app.config.ts`: usunięcie zduplikowanego wywołania `provideServiceWorker(...)`, dodanie `provideAnimationsAsync()` (lub konfiguracji animacji wymaganej przez Angular Material 22) oraz providera inicjalizującego trwałość pamięci IndexedDB (`navigator.storage?.persist()`).
   - `sheriff.config.ts`: weryfikacja i doprecyzowanie `depRules`, aby moduły `domains/<domena>/data` mogły bezpiecznie korzystać z `domains/shared/data` (np. klasy `FinancesDatabase`), a moduły `ui-*` mogły używać wspólnych komponentów `domains/shared/ui-*`, przy zachowaniu 100% blokady importów pomiędzy różnymi domenami biznesowymi (`'domain:*': [sameTag, 'domain:shared']`).
   - `src/styles.scss` oraz `src/index.html`: konfiguracja motywu Angular Material 3 (jasny + obsługa ciemnego), fontów i ikon Material Symbols oraz zmiennych CSS układu _mobile-first_ (uwzględnienie `env(safe-area-inset-bottom)` pod przyszły telefon/Capacitor).

2. **Narzędzia czystej matematyki i dat (bez zależności od Angular DI):**
   - `src/app/domains/shared/util-money/money.types.ts`
   - `src/app/domains/shared/util-money/money.utils.ts`
   - `src/app/domains/shared/util-money/money.utils.spec.ts`
   - `src/app/domains/shared/util-date/year-month.types.ts`
   - `src/app/domains/shared/util-date/year-month.utils.ts`
   - `src/app/domains/shared/util-date/year-month.utils.spec.ts`

3. **Baza danych IndexedDB (Dexie.js) i modele bazowe:**
   - `src/app/domains/shared/data/base-entity.model.ts`
   - `src/app/domains/shared/data/finances.db.ts`
   - `src/app/domains/shared/data/storage-persistence.service.ts`

> **Uwaga:** Nie twórz żadnych plików `index.ts` (`enableBarrelLess: true`).

---

## 3. Szczegóły Implementacyjne

### 3.1. `util-money` (Arytmetyka Groszowa)

Zaimplementuj i przetestuj czyste funkcje:

- `plnToCents(plnValue: number | string): MoneyCents` – bezpieczna konwersja wejścia użytkownika (np. `"123,45"` lub `"123.45"`) na liczbę całkowitą groszy (`12345`).
- `centsToPlnNumber(cents: MoneyCents): number` – konwersja do liczby zmiennoprzecinkowej na potrzeby formularzy (`123.45`).
- `formatPln(cents: MoneyCents): string` – formatowanie `Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' })`.
- `allocateByWeights(totalCents: MoneyCents, weights: readonly [number, number]): [MoneyCents, MoneyCents]` – podział kwoty na dwie osoby metodą największych reszt (suma obu części musi **zawsze** równać się `totalCents`, również dla `0,01 zł` i ułamków `50/50`).

### 3.2. `util-date` (Obsługa Miesięcy Rozliczeniowych)

- `getCurrentYearMonth(now?: Date): YearMonth` – zwraca np. `"2026-12"`.
- `shiftYearMonth(ym: YearMonth, deltaMonths: number): YearMonth` – przesuwa miesiąc w przód/tył (np. `"2026-12" + 1 -> "2027-01"`).
- `formatYearMonthLabel(ym: YearMonth, locale?: string): string` – zwraca np. `"Grudzień 2026"`.
- `clampDayToMonth(ym: YearMonth, dayOfMonth: number): string` – przekształca dzień `1..31` na poprawną datę `YYYY-MM-DD` (np. dzień `31` w lutym zamienia na `2026-02-28`).

### 3.3. `FinancesDatabase` (Dexie.js v1)

Zdefiniuj klasę rozszerzającą `Dexie` o nazwie bazy `'finances-app-db'` oraz wersję `version(1).stores({...})` zawierającą indeksy pod szybkie zapytania miesięczne i przyszłą synchronizację:

- `members: 'id, roleOrder, updatedAt'`
- `paymentDestinations: 'id, kind, ownerMemberId, updatedAt'`
- `categories: 'id, isSystem, updatedAt'`
- `monthlyIncomes: 'id, yearMonth, [yearMonth+memberId], updatedAt'`
- `monthlySettings: 'id, &yearMonth, updatedAt'`
- `obligationTemplates: 'id, kind, isActive, updatedAt'`
- `monthlyObligations: 'id, yearMonth, templateId, paymentStatus, dueDate, updatedAt'`
- `sharedExpenses: 'id, yearMonth, date, categoryId, paidByMemberId, updatedAt'`
- `settlements: 'id, yearMonth, date, fromMemberId, toMemberId, updatedAt'`

Dodaj helper `createEntityMeta(now = Date.now())` generujący `{ id: crypto.randomUUID(), createdAt: now, updatedAt: now, deletedAt: null }`.

---

## 4. Kryteria Akceptacji

- [ ] Brak duplikatu `provideServiceWorker` w `app.config.ts`.
- [ ] Reguły `sheriff.config.ts` pozwalają na import z `domains/shared/data` i `domains/shared/util-*` w innych domenach, jednocześnie blokując importy krzyżowe między domenami biznesowymi.
- [ ] Testy jednostkowe `money.utils.spec.ts` pokrywają przypadki brzegowe (`0 zł`, `0,01 zł`, nieparzyste kwoty `50/50`, separatory przecinkowe i kropkowe, kwoty ujemne przy korektach).
- [ ] Testy jednostkowe `year-month.utils.spec.ts` pokrywają przełom roku (`12 -> 01`, `01 -> 12`) i lata przestępne (`29.02`).
- [ ] Aplikacja inicjalizuje bazę `finances-app-db` w IndexedDB bez błędów w konsoli.

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
