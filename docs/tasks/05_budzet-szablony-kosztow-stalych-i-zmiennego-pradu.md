# Zadanie 05: Budżet – Szablony Kosztów Stałych, Pul Wspólnych i Zmiennego Prądu

## 1. Cel Zadania

Umożliwienie definiowania i aktualizowania wszystkich zobowiązań budżetu domowego:

- **kosztów stałych** (np. kredyt hipoteczny, ubezpieczenie, wspólnota mieszkaniowa, internet),
- **pul wpłacanych na Konto Wspólne** (np. jedzenie i zakupy domowe),
- **kosztów zmiennych (w szczególności prądu i innych mediów rozliczanych wg zużycia)** z elastycznym wyborem strategii planowania i cyklu rozliczeniowego, wraz z generowaniem migawek opłat na konkretny miesiąc (`monthlyObligations`).

---

## 2. Zakres Prac i Struktura Plików

1. **Modele i rozbudowa repozytorium budżetu (`domains/budget/data`):**
   - `src/app/domains/budget/data/obligation-template.model.ts`
   - `src/app/domains/budget/data/monthly-obligation.model.ts`
   - Rozszerzenie `BudgetRepository` oraz `DexieBudgetRepository` o operacje CRUD dla `obligationTemplates` i `monthlyObligations`.
   - `src/app/domains/budget/data/obligations.store.ts` – zarządzanie szablonami i materializacją planu opłat na aktywny miesiąc.

2. **Czysta logika generowania miesiąca i estymacji kosztów zmiennych (`domains/budget/util-obligations`):**
   - `src/app/domains/budget/util-obligations/month-generator.utils.ts`
   - `src/app/domains/budget/util-obligations/variable-bill.estimator.ts`
   - `src/app/domains/budget/util-obligations/variable-bill.estimator.spec.ts`

3. **Komponenty UI i widok zarządzania opłatami (`domains/budget`):**
   - `src/app/domains/budget/ui-obligation-form-dialog/obligation-form-dialog.component.ts` – formularz dodawania/edycji zobowiązania:
     - Nazwa, Kategoria, Rodzaj (`Opłata stała`, `Opłata zmienna (np. Prąd)`, `Pula na Konto Wspólne`).
     - Kwota bazowa/szacunkowa, Dzień terminu płatności (`1..31`), Miejsce wpłaty ("Gdzie wpłacać" z listy kont/odbiorców).
     - Tryb przypisania płatnika: `Automatycznie (optymalny podział)`, `Przypięte na stałe do Osoby 1/2` (np. kredyt schodzi z konta Osoby 1), `Opłacane z Konta Wspólnego`.
     - Sekcja dla `VARIABLE_BILL` (np. Prąd): cykl (`Co miesiąc`, `Co 2 miesiące`, `Kwartalnie`, `Nieregularnie`) oraz strategia (`Prognoza -> korekta po fakturze`, `Tylko gdy przyjdzie faktura`, `Stała rezerwa miesięczna na Koncie Wspólnym`).
   - `src/app/domains/budget/ui-obligation-template-list/obligation-template-list.component.ts`
   - `src/app/domains/budget/feature-obligations/obligations-manage.page.ts` (dostępna jako zakładka/widok konfiguracji stałych kosztów w sekcji Budżet).

---

## 3. Szczegóły Implementacyjne

- **Jak działa estymacja zmiennego prądu (`variable-bill.estimator.ts`):**
  1. W trybie `'ESTIMATE_THEN_ACTUAL'`: przy generowaniu nowego miesiąca estymator sprawdza do 3 ostatnich potwierdzonych rachunków (`amountStatus === 'CONFIRMED'`) dla danego `templateId`. Jeśli istnieją, proponuje ich średnią arytmetyczną (zaokrągloną do pełnych groszy) jako `plannedAmountCents` ze statusem `'ESTIMATED'`; jeśli brak historii – bierze `defaultAmountCents` z szablonu.
  2. W trybie `'INVOICE_ONLY'` przy cyklu `'BIMONTHLY'` (co 2 miesiące): w miesiącach parzystych/nieparzystych niewypadających w cyklu tworzy pozycję ze statusem `'SKIPPED_CYCLE'` (`0 zł`, z możliwością ręcznego aktywowania jednym kliknięciem, gdyby faktura przyszła wcześniej).
  3. W trybie `'MONTHLY_RESERVE'`: co miesiąc tworzy stałą pozycję rezerwową kierowaną na Konto Wspólne (`defaultAmountCents`), dzięki czemu skoki rachunków za prąd są wygładzone w budżecie domowym.
- **Bezpieczna aktualizacja stawek w czasie:**
  - Gdy użytkownik zmienia stawkę kosztu (np. wzrósł czynsz do wspólnoty albo zmieniła się rata kredytu), dialog pyta:
    - _"Zastosuj tylko w bieżącym miesiącu (`YYYY-MM`)"_ (aktualizuje tylko `MonthlyObligation`), lub
    - _"Zastosuj w bieżącym miesiącu i zaktualizuj szablon na przyszłe miesiące"_ (aktualizuje bieżące `MonthlyObligation` oraz `ObligationTemplate.defaultAmountCents`, **nie ruszając zamkniętych miesięcy historycznych**!).

---

## 4. Kryteria Akceptacji

- [ ] Użytkownik może zdefiniować pełny zestaw zobowiązań: Kredyt, Ubezpieczenie, Wspólnota, Prąd (jako koszt zmienny), Jedzenie (jako pula na Konto Wspólne).
- [ ] Każde zobowiązanie posiada przypisany termin (`dueDayOfMonth`) oraz miejsce wpłaty (`paymentDestinationId`).
- [ ] Zmiana kwoty kredytu lub czynszu w bieżącym miesiącu nie nadpisuje kwot w poprzednich miesiącach.
- [ ] Testy jednostkowe Vitest weryfikują wszystkie 3 strategie zmiennego rachunku za prąd oraz generowanie migawek miesiąca.

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
