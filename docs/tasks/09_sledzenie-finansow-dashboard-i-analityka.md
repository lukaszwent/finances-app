# Zadanie 09: Śledzenie Finansów – Dashboard i Analityka Miesięczna

## 1. Cel Zadania

Zbudowanie przekrojowego pulpitu nawigacyjnego i modułu śledzenia finansów (`/dashboard`, domena `analytics`), który łączy obraz z budżetu stałego/zmiennego oraz bieżących wydatków z modułu Tricount.

Para widzi w jednym miejscu: ile łącznie zarobili w danym miesiącu, ile poszło na rachunki (kredyt, wspólnota, prąd), ile wydali na jedzenie i bieżące zakupy, czy mieszczą się w zaplanowanej puli Konta Wspólnego, jak kształtują się wydatki wg kategorii oraz jak zmieniały się rachunki za prąd na przestrzeni ostatnich miesięcy.

---

## 2. Zakres Prac i Struktura Plików

1. **Modele projekcji i repozytorium odczytu (`domains/analytics/data`):**
   - `src/app/domains/analytics/data/monthly-financial-snapshot.model.ts`
   - `src/app/domains/analytics/data/analytics.repository.ts` (`abstract class AnalyticsRepository`)
   - `src/app/domains/analytics/data/dexie-analytics.repository.ts` – wykonuje zoptymalizowane zapytania tylko-do-odczytu na `FinancesDatabase` (z `domains/shared/data`), nie importując niczego z `domains/budget` ani `domains/tricount` (100% zgodności z Sheriff!).
   - `src/app/domains/analytics/data/analytics.store.ts`

2. **Czyste funkcje agregacji finansowych (`domains/analytics/util-metrics`):**
   - `src/app/domains/analytics/util-metrics/financial-metrics.calculator.ts`
   - `src/app/domains/analytics/util-metrics/financial-metrics.calculator.spec.ts`

3. **Komponenty wizualizacji (czysty SVG / CSS + Angular Material – zero ciężkich zewnętrznych bibliotek wykresów, żeby utrzymać mały rozmiar bundla!):**
   - `src/app/domains/analytics/ui-kpi-summary/kpi-summary.component.ts` – 4 główne karty KPI:
     1. **Łączne Przychody Pary** (oraz podział Osoba 1 / Osoba 2),
     2. **Koszty Budżetowe i Rachunki** (opłacone vs pozostałe do zapłaty w tym miesiącu),
     3. **Wydatki Bieżące i Wykorzystanie Konta Wspólnego** (np. wydano `1 640 zł` z `2 200 zł` puli na jedzenie – pasek postępu `75%`),
     4. **Wolne Środki / Oszczędności Netto** (ile zostaje obu osobom po opłaceniu wszystkich zobowiązań i zakupów + stopa oszczędności w `%`).
   - `src/app/domains/analytics/ui-category-breakdown/category-breakdown.component.ts` – czytelny wykres paskowy / pierścieniowy SVG pokazujący udział kategorii (Kredyt, Wspólnota, Prąd/Media, Jedzenie, Transport, Rozrywka...) w całkowitych kosztach miesiąca.
   - `src/app/domains/analytics/ui-variable-bills-trend/variable-bills-trend.component.ts` – wykres słupkowy historii kosztów zmiennych (np. **Prąd** za ostatnie 6–12 miesięcy z oznaczeniem średniej miesięcznej).
   - `src/app/domains/analytics/ui-upcoming-deadlines-widget/upcoming-deadlines-widget.component.ts` – skrót najbliższych 3 nieopłaconych terminów w tym miesiącu + aktualny status salda Tricount z szybkimi linkami (`routerLink`) do `/schedule` oraz `/tricount`.
   - `src/app/domains/analytics/feature-dashboard/dashboard.page.ts` – główna strona `/dashboard`.

---

## 3. Szczegóły Implementacyjne

- **Unikanie podwójnego liczenia Konta Wspólnego (ważna reguła księgowa!):**
  - W budżecie planujemy np. `2 200 zł` zasilenia Konta Wspólnego (`JOINT_POOL`), a w trakcie miesiąca wpisujemy w Tricount konkretne paragony ze sklepu opłacone z `JOINT_ACCOUNT` (np. Lidl `240 zł`, Biedronka `180 zł`).
  - Kalkulator `financial-metrics.calculator.ts` musi poprawnie rozróżniać:
    - **Planowane obciążenie budżetu** (uwzględnia całą zaplanowaną pulę `2 200 zł`),
    - **Rzeczywiste wydatki konsumpcyjne wg kategorii** (pokazuje faktycznie wydane paragony z `JOINT_ACCOUNT` + wydatki osobiste z `MEMBER_PERSONAL` + rachunki `FIXED_BILL`/`VARIABLE_BILL`, a także informuje ile niewydanej puli zostało jeszcze na Koncie Wspólnym!).
  - Napisz na to dedykowany test jednostkowy w `financial-metrics.calculator.spec.ts`.

---

## 4. Kryteria Akceptacji

- [ ] Dashboard poprawnie agreguje przychody, rachunki stałe/zmienne i wydatki Tricount dla wybranego miesiąca.
- [ ] Brak podwójnego liczenia wpłat na Konto Wspólne i wydatków opłaconych z Konta Wspólnego.
- [ ] Wykres historii kosztów zmiennych prezentuje zmiany kwot rachunków (np. za prąd) pomiędzy kolejnymi miesiącami.
- [ ] Wykresy SVG są w pełni responsywne (czytelne na telefonie 375px oraz na pełnym ekranie MacBooka) i nie przekraczają budżetu rozmiaru bundla `500kB warning` w `angular.json`.

## 5. Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
