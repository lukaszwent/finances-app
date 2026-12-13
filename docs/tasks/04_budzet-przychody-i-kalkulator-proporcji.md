# Zadanie 04: Budżet – Przychody Dwóch Osób, Terminy Wypłat i Kalkulator Proporcji

## 1. Cel Zadania

Zbudowanie pierwszego filaru domeny `budget`: rejestrowania i aktualizowania miesięcznych przychodów obu osób (wraz z oczekiwanym dniem wpływu na konto, np. 10. dzień miesiąca), automatycznego przenoszenia stałych wynagrodzeń na nowy miesiąc oraz wyliczania **proporcji udziału w kosztach wspólnych** (np. `60,00% : 40,00%`) z opcją ręcznego nadpisania stosunku podziału.

---

## 2. Zakres Prac i Struktura Plików

1. **Czysta logika wyliczania proporcji (`domains/budget/util-ratio`):**
   - `src/app/domains/budget/util-ratio/income-ratio.calculator.ts`
   - `src/app/domains/budget/util-ratio/income-ratio.calculator.spec.ts`

2. **Modele i warstwa danych domeny budżetu (`domains/budget/data`):**
   - `src/app/domains/budget/data/monthly-income.model.ts`
   - `src/app/domains/budget/data/monthly-settings.model.ts`
   - `src/app/domains/budget/data/budget.repository.ts` (`abstract class BudgetRepository`)
   - `src/app/domains/budget/data/dexie-budget.repository.ts`
   - `src/app/domains/budget/data/budget-income.store.ts` (reaguje na zmianę `ActiveMonthStore.activeMonth()` i ładuje przychody oraz ustawienia proporcji dla wybranego `YearMonth`).

3. **Komponenty UI i Smart Component (`domains/budget`):**
   - `src/app/domains/budget/ui-income-card/income-card.component.ts` – karta przychodów pojedynczej osoby (lista źródeł przychodu w miesiącu, dzień wypłaty, status "Wpłynęło", przyciski dodaj/edytuj/usuń).
   - `src/app/domains/budget/ui-ratio-summary-bar/ratio-summary-bar.component.ts` – wizualny pasek podziału procentowego (np. `Łukasz 60% | Ania 40%`) z przełącznikiem trybu: `Według przychodów` vs `Własna proporcja`.
   - `src/app/domains/budget/feature-overview/budget-overview.page.ts` – strona `/budget` integrująca sekcję przychodów i proporcji (w Zadaniu 06 rozbudujemy ją o tablicę podziału kosztów).

---

## 3. Szczegóły Implementacyjne

- **Inicjalizacja nowego miesiąca:**
  - Gdy użytkownik przełączy się na nowy miesiąc (np. Styczeń 2027), w którym nie ma jeszcze wpisanych przychodów, `BudgetIncomeStore` oferuje akcję _"Skopiuj stałe przychody z poprzedniego miesiąca"_ (lub inicjuje pozycje oznaczone `isRecurringDefault: true`), dzięki czemu nie trzeba co miesiąc przepisywać podstawowej pensji, a można łatwo dopisać jednorazową premię lub zmienić kwotę po podwyżce.
- **Punkty bazowe (`Basis Points`, `10000 = 100.00%`):**
  - Kalkulator `calculateHouseholdRatio(...)` zwraca zarówno dokładne wagi zmiennoprzecinkowe do obliczeń, jak i zaokrąglone udziały w punktach bazowych sumujące się do `10000` (np. `6667` i `3333` -> `66,67%` i `33,33%`).
- **Fallback bezpieczeństwa:**
  - Gdy suma przychodów obu osób w miesiącu wynosi `0 zł`, kalkulator zwraca bezpieczne `50,00% / 50,00%` z flagą `isFallbackEqual: true`, informując użytkownika w UI, że do wyznaczenia proporcji należy uzupełnić przychody.

---

## 4. Kryteria Akceptacji

- [ ] Można dodać wiele źródeł przychodu dla Osoby 1 i Osoby 2 w danym miesiącu (np. pensja do 10. dnia + dodatkowy wpływ do 25. dnia).
- [ ] Zmiana kwoty przychodu natychmiast przelicza pasek proporcji (np. `9 000 zł` i `6 000 zł` -> `60,00%` / `40,00%`).
- [ ] Użytkownik może opcjonalnie przełączyć miesiąc na tryb `CUSTOM` (np. sztywne `50% / 50%` lub `55% / 45%`) i wrócić jednym kliknięciem do trybu `BY_INCOME`.
- [ ] Edycja przychodu w grudniu nie modyfikuje przychodów zapisanych w listopadzie.
- [ ] Testy jednostkowe Vitest weryfikują obliczenia proporcji dla równych, nierównych i zerowych przychodów.

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
