# Zadanie 06: Silnik Optymalnego Podziału Kosztów i Tablica Przypisań

## 1. Cel Zadania

Zaimplementowanie kluczowej funkcji biznesowej aplikacji: **Silnika Optymalnego Podziału Kosztów (`Allocation Engine`)** oraz wizualnej tablicy podziału w widoku `/budget`.

Na podstawie przychodów (proporcji z Zadania 04) oraz listy opłat miesiąca (z Zadania 05) aplikacja wyznacza czytelny plan obowiązków: **kto płaci które konkretne rachunki (np. Osoba A: kredyt i ubezpieczenie; Osoba B: wspólnota i prąd) oraz ile każda z osób dopłaca na Konto Wspólne (lub przelewa tytułem wyrównania)**, tak aby końcowe obciążenie obu osób zgadzało się co do grosza z wyznaczoną proporcją przychodów.

---

## 2. Zakres Prac i Struktura Plików

1. **Algorytm matematyczny podziału (`domains/budget/util-allocation`):**
   - `src/app/domains/budget/util-allocation/allocation.types.ts`
   - `src/app/domains/budget/util-allocation/allocation.engine.ts`
   - `src/app/domains/budget/util-allocation/allocation.engine.spec.ts`

2. **Integracja z warstwą stanu (`domains/budget/data`):**
   - `src/app/domains/budget/data/budget-allocation.facade.ts` – łączy przez `computed()` sygnały z `BudgetIncomeStore` oraz `ObligationsStore`, udostępniając gotowy wynik podziału `allocationPlan()` oraz akcje zmiany przypisania rachunku (`pinObligationToMember`, `setObligationAuto`, `setObligationJointAccount`).

3. **Komponenty UI i rozbudowa widoku głównego budżetu (`domains/budget`):**
   - `src/app/domains/budget/ui-allocation-board/allocation-board.component.ts` (+ `.html`, `.scss`) – 3-kolumnowa (na Desktopie) / kafelkowa (na Mobile) tablica podziału:
     1. **Płaci Osoba 1** (lista przypisanych rachunków + wyliczona kwota wpłaty na Konto Wspólne + podsumowanie: `Suma = X zł (60%)`).
     2. **Płaci Osoba 2** (lista przypisanych rachunków + wyliczona kwota wpłaty na Konto Wspólne + podsumowanie: `Suma = Y zł (40%)`).
     3. **Konto Wspólne – Bilans Puli** (pokazuje skąd biorą się środki na koncie wspólnym: `Wpłata Osoby 1 + Wpłata Osoby 2 = Budżet na jedzenie + Rachunki opłacane z Konta Wspólnego`).
   - `src/app/domains/budget/ui-transfer-summary-card/transfer-summary-card.component.ts` – zwięzłe podsumowanie działań w prostych zdaniach (np. _"Łukasz opłaca Kredyt i Ubezpieczenie oraz przelewa 500,00 zł na Konto Wspólne. Ania opłaca Wspólnotę i Prąd oraz przelewa 1 700,00 zł na Konto Wspólne."_).
   - Rozbudowa `src/app/domains/budget/feature-overview/budget-overview.page.ts` o powyższe komponenty.

---

## 3. Szczegóły Implementacyjne

- **Dokładna implementacja wzorów z [`docs/02-model-danych-i-algorytmy.md`](../../02-model-danych-i-algorytmy.md#32-algorytm-optymalnego-podzia%C5%82u-koszt%C3%B3w-allocatemonthlyobligations):**
  - Szanuj pozycje z `payerMode === 'PINNED_MEMBER'` (ikona pinezki na karcie rachunku).
  - Dla pozycji `payerMode === 'AUTO'` znajdź przydział minimalizujący jakiekolwiek przekroczenie docelowego udziału $T_k$ (dzięki czemu w 95% przypadków nie jest potrzebny żaden przelew między osobistymi kontami partnerów – całe wyrównanie wchłaniają wpłaty na Konto Wspólne!).
  - Obsłuż przypadek brzegowy **przeciążenia jednej osoby ($D_1 > T_1$)** – np. gdy sam kredyt przypięty do Osoby 1 wynosi `4 500 zł`, a jej proporcjonalny udział w całym budżecie to `4 200 zł`:
    - Wpłata Osoby 1 na Konto Wspólne wynosi `0,00 zł`,
    - Osoba 2 zasila całe Konto Wspólne oraz widzi wyraźnie wyliczony **przelew wyrównujący dla Osoby 1 na kwotę `300,00 zł`**.
  - Obsłuż przypadek gospodarstwa **bez Konta Wspólnego ($P\_{\text{joint}} = 0$)**: wtedy różnica między $D_k$ a $T_k$ jest od razu prezentowana jako pojedynczy przelew wyrównujący między partnerami.
- **Interaktywność na żywo:**
  - Kliknięcie przy dowolnym rachunku przycisku _"Przepnij na drugą osobę"_ aktualizuje przypisanie w `MonthlyObligation` i w ułamku milisekundy przelicza przez Signals kwoty dopłat na Konto Wspólne.

---

## 4. Kryteria Akceptacji

- [ ] Dla przykładu referencyjnego z dokumentacji (`9 000 zł` / `6 000 zł`, koszty `7 000 zł`: kredyt `3 500`, ubezp. `200`, wspólnota `800`, prąd `300`, konto wspólne `2 200`) silnik wylicza dokładnie obciążenie `4 200,00 zł` (60%) i `2 800,00 zł` (40%) oraz zgodne co do grosza wpłaty na Konto Wspólne.
- [ ] Użytkownik może ręcznie przypiąć dowolny rachunek do Osoby 1, Osoby 2 lub Konta Wspólnego, a także zresetować podział do automatycznej optymalizacji (`AUTO`).
- [ ] Suma obciążeń netto Osoby 1 i Osoby 2 **zawsze** równa się co do 1 grosza łącznej sumie kosztów `C_total`.
- [ ] Testy jednostkowe `allocation.engine.spec.ts` pokrywają: scenariusz standardowy, scenariusz przeciążenia kredytem ($D_1 > T_1$), brak konta wspólnego ($P_{\text{joint}} = 0$), kwoty nieparzyste co do 1 grosza oraz rachunki o wartości `0 zł` (`SKIPPED_CYCLE`).

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
