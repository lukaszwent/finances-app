# Zadanie 08: Moduł Tricount – Wydatki Bieżące, 5 Trybów Podziału i Rozliczenia Długów

## 1. Cel Zadania

Zbudowanie pełnoprawnego modułu rozliczeń wydatków wspólnych w stylu **Tricount** (`/tricount`), zintegrowanego z realiami pary posiadającej zarówno konta osobiste, jak i Konto Wspólne oraz wyliczoną proporcję dochodów.

Użytkownik może błyskawicznie dopisać wydatek (kto zapłacił, z jakiego źródła, za co i jak dzielimy koszt), na żywo widzieć podsumowanie **kto komu ile jest aktualnie winien** (globalnie oraz w wybranym miesiącu) i jednym przyciskiem zarejestrować przelew wyrównujący (**"Rozlicz dług / Settle up"**).

---

## 2. Zakres Prac i Struktura Plików

1. **Port odczytu proporcji budżetu (`domains/shared/data`):**
   - `src/app/domains/shared/data/household-ratio-read.port.ts` (`abstract class HouseholdRatioReadPort`) – udostępnia aktualną proporcję udziałów pary dla danego `YearMonth` (implementowany w warstwie danych bez łamania granic Sheriff pomiędzy `tricount` a `budget`) oraz podpięcie implementacji `VariableBillAdjustmentPort` z Zadania 07.

2. **Kalkulator podziału wydatków i salda netto (`domains/tricount/util-balance`):**
   - `src/app/domains/tricount/util-balance/expense-splitter.utils.ts`
   - `src/app/domains/tricount/util-balance/tricount-balance.calculator.ts`
   - `src/app/domains/tricount/util-balance/tricount-balance.calculator.spec.ts`

3. **Modele, repozytorium i Signal Store (`domains/tricount/data`):**
   - `src/app/domains/tricount/data/shared-expense.model.ts`
   - `src/app/domains/tricount/data/settlement.model.ts`
   - `src/app/domains/tricount/data/tricount.repository.ts` (`abstract class TricountRepository`)
   - `src/app/domains/tricount/data/dexie-tricount.repository.ts`
   - `src/app/domains/tricount/data/tricount.store.ts`

4. **Komponenty UI i Smart Component (`domains/tricount`):**
   - `src/app/domains/tricount/ui-balance-banner/balance-banner.component.ts` – wyraźna karta na górze ekranu:
     - stan `0,00 zł`: _"Jesteście całkowicie rozliczeni!"_,
     - stan długu: np. _"Ania jest winna Łukaszowi: 142,50 zł"_ + przycisk **"Rozlicz teraz"**.
   - `src/app/domains/tricount/ui-expense-form-dialog/expense-form-dialog.component.ts` – szybki formularz dodawania/edycji wydatku z podglądem na żywo ile przypada na każdą osobę:
     - Kwota, Tytuł, Kategoria, Data,
     - **Kto / Skąd płacił:** `Osoba 1 (własne środki)`, `Osoba 2 (własne środki)`, `Konto Wspólne`,
     - **Jak dzielimy:**
       1. `Po równo (50% / 50%)` – klasyczny Tricount,
       2. `Proporcjonalnie wg dochodów` (automatycznie pobiera np. `60% / 40%` z wybranego miesiąca!),
       3. `Dokładne kwoty (PLN)` – walidacja, że suma pól równa się kwocie całkowitej,
       4. `Własne procenty (%)` – walidacja sumy `100%`,
       5. `100% za jedną osobę` ("Założyłem w całości za drugą osobę" lub "Wydatek prywatny opłacony ze wspólnej karty").
   - `src/app/domains/tricount/ui-settle-up-dialog/settle-up-dialog.component.ts` – dialog rejestracji zwrotu z domyślnie podstawioną pełną kwotą aktualnego długu i kierunkiem przelewu (z możliwością wpisania częściowej spłaty).
   - `src/app/domains/tricount/ui-activity-feed/activity-feed.component.ts` – połączona chronologicznie lista wydatków i rozliczeń z filtrowaniem po kategorii i płatniku.
   - `src/app/domains/tricount/feature-expenses/tricount.page.ts` – główna strona `/tricount`.

---

## 3. Szczegóły Implementacyjne

- **Saldo narastające (Cumulative Net Balance):**
  - W prawdziwym życiu niespłacony dług z listopada przechodzi na grudzień! Dlatego `TricountStore` wylicza:
    - **Aktualne saldo całkowite** (ze wszystkich nieusuniętych wydatków i rozliczeń w bazie) – decyduje o tym, kto komu ile ma przelać w tej chwili,
    - **Bilans wybranego miesiąca** – podsumowanie samych zakupów z aktywnego `YearMonth`.
- **Obsługa wydatków z Konta Wspólnego:**
  - Wydatek wspólny opłacony z `JOINT_ACCOUNT` zapisuje się w historii (dzięki czemu widzimy pełne śledzenie wydatków na jedzenie/dom w Analityce!) i ma wpływ `0,00 zł` na dług osobisty między partnerami.
  - Wydatek prywatny jednej osoby (`FULL_FOR_MEMBER`) opłacony omyłkowo kartą do `JOINT_ACCOUNT` automatycznie nalicza korektę należną drugiej osobie wg jej udziału w Koncie Wspólnym (zgodnie ze wzorem z `docs/02-model-danych-i-algorytmy.md`).

---

## 4. Kryteria Akceptacji

- [ ] Dodanie wydatku `100,00 zł` zapłaconego przez Osobę 1 w trybie `50/50` natychmiast pokazuje, że Osoba 2 jest winna Osobie 1 `50,00 zł`.
- [ ] Dodanie wydatku `100,00 zł` zapłaconego przez Osobę 1 w trybie `Proporcjonalnie` (przy proporcji `60/40`) pokazuje dług Osoby 2 równy `40,00 zł`.
- [ ] Zarejestrowanie rozliczenia ("Settle up") na pełną kwotę długu zeruje saldo do `0,00 zł` i zapisuje wpis w historii aktywności.
- [ ] Wszystkie 5 trybów podziału radzą sobie z nieparzystymi groszami (np. `10,01 zł` na pół -> `5,01 zł` i `5,00 zł`, suma zawsze `10,01 zł`).
- [ ] Testy jednostkowe Vitest weryfikują kalkulator salda dla serii wydatków osobistych, wspólnych, częściowych spłat i nadpłat.

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
