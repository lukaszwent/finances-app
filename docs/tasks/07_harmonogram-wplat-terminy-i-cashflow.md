# Zadanie 07: Harmonogram Wpłat ("Co, Kto, Gdzie i Do Kiedy"), Rozliczanie Zmiennego Prądu i Kontrola Cashflow

## 1. Cel Zadania

Zbudowanie widoku operacyjnego miesiąca (`/schedule`), który odpowiada na codzienne pytanie pary: **kto, za co, jaką kwotę, na jakie konto ("gdzie") i do kiedy musi wpłacić w tym miesiącu**, wraz z:

- oznaczaniem opłat i wpłat na Konto Wspólne jako zrealizowanych (`PAID`),
- wprowadzaniem realnej kwoty zmiennego rachunku po nadejściu faktury (np. za **prąd**),
- analizą płynności terminowej (**Cashflow Check** – ostrzeżenie, jeśli termin opłaty przypada przed dniem wypłaty danej osoby).

---

## 2. Zakres Prac i Struktura Plików

1. **Logika osi czasu i kontroli płynności (`domains/budget/util-schedule`):**
   - `src/app/domains/budget/util-schedule/schedule-timeline.builder.ts`
   - `src/app/domains/budget/util-schedule/cashflow-buffer.analyzer.ts`
   - `src/app/domains/budget/util-schedule/cashflow-buffer.analyzer.spec.ts`

2. **Port korekty różnicy rachunku zmiennego (`domains/shared/data`):**
   - `src/app/domains/shared/data/variable-bill-adjustment.port.ts` (`abstract class VariableBillAdjustmentPort`) – czysty kontrakt pozwalający w Zadaniu 08 zaksięgować różnicę z faktury za prąd bezpośrednio w saldzie Tricount bez łamania izolacji domen Sheriff (`domain:budget` nie importuje `domain:tricount`).

3. **Komponenty UI i Smart Component (`domains/budget`):**
   - `src/app/domains/budget/ui-schedule-filters/schedule-filters.component.ts` – filtrowanie listy: `Wszystkie`, `Tylko Osoba 1`, `Tylko Osoba 2`, `Do opłacenia`, `Opłacone`.
   - `src/app/domains/budget/ui-schedule-timeline/schedule-timeline.component.ts` – chronologiczna lista zdarzeń miesiąca (`1..31` dzień miesiąca) łącząca:
     - spodziewane wpływy wynagrodzeń (zielone znaczniki wpływu),
     - rachunki bezpośrednie (kredyt, ubezpieczenie, wspólnota, prąd) ze wskazaniem **kto płaci**, **gdzie wpłacić** (nazwa konta/odbiorcy + podpowiedź nr rachunku/eBOK) i **ile dni zostało** (lub wyróżnieniem zaległości po terminie),
     - wyliczone wpłaty obu osób na Konto Wspólne.
   - `src/app/domains/budget/ui-confirm-variable-bill-dialog/confirm-variable-bill-dialog.component.ts` – dedykowany dialog dla opłat zmiennych (np. _"Przyszła faktura za Prąd"_):
     - pokazuje kwotę prognozowaną (np. `~300,00 zł`), pozwala wpisać kwotę z faktury (np. `350,00 zł`), zaktualizować dokładną datę płatności i notatkę (nr faktury),
     - pozwala wybrać sposób rozliczenia różnicy (`+50,00 zł`):
       1. _Przelicz bieżące wpłaty na Konto Wspólne_ (zalecane, gdy wpłaty na Konto Wspólne w tym miesiącu nie zostały jeszcze wykonane), lub
       2. _Dolicz różnicę proporcjonalną do salda rozliczeń Tricount_ (zalecane, gdy wpłaty na Konto Wspólne poszły już na początku miesiąca).
   - `src/app/domains/budget/ui-cashflow-alert/cashflow-alert.component.ts` – baner informujący o wymaganym buforze gotówki przed dniem wypłaty.
   - `src/app/domains/budget/feature-schedule/payment-schedule.page.ts` – główna strona `/schedule`.

---

## 3. Szczegóły Implementacyjne

- **Analizator płynności (`analyzePrePaydayBuffer`):**
  - Dla każdej osoby porównuje dzień jej głównego przychodu (`min(expectedDayOfMonth)`) z terminami przypisanych jej opłat (`dueDay < incomeDay`).
  - Jeśli przed dniem wypłaty wypadają płatności (np. wspólnota płatna do `5.` dnia, a pensja wpływa `10.` dnia), zwraca ostrzeżenie z dokładną kwotą wymaganego salda początkowego na koncie tej osoby 1. dnia miesiąca.
- **Postęp miesiąca:**
  - Wyświetl pasek postępu opłat miesiąca (np. `Opłacono 4 z 6 zobowiązań (5 900,00 zł / 7 000,00 zł)`).

---

## 4. Kryteria Akceptacji

- [ ] Każda pozycja w harmonogramie wyraźnie pokazuje 4 informacje: **Co** (nazwa), **Kto** (przypisana osoba), **Gdzie** (konto docelowe/odbiorca + podpowiedź), **Do kiedy** (data + badge statusu `Przed terminem` / `Dziś` / `Po terminie` / `Opłacone`).
- [ ] Można jednym kliknięciem oznaczyć opłatę lub wpływ przychodu jako zrealizowane oraz cofnąć oznaczenie.
- [ ] Wprowadzenie rzeczywistej kwoty faktury za prąd zmienia status pozycji z `ESTIMATED` (`~`) na `CONFIRMED` i poprawnie aktualizuje plan budżetu (lub wywołuje port korekty).
- [ ] Testy jednostkowe Vitest weryfikują wykrywanie luki płynnościowej przed wypłatą (`cashflow-buffer.analyzer.spec.ts`).

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
