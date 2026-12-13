# Zadanie 02: App Shell, Nawigacja Mobile-First i Globalny Kontekst Miesiąca

## 1. Cel Zadania

Zbudowanie głównego szkieletu interfejsu użytkownika (**App Shell**), który dopasowuje się responsywnie do okna desktopowego na macOS (boczny panel nawigacyjny) oraz do ekranu telefonu (dolny pasek nawigacji + kompaktowy nagłówek), wraz z globalnym przełącznikiem aktywnego miesiąca rozliczeniowego (`ActiveMonthStore`) opartym o Angular Signals i szkieletem routingu lazy-loaded dla poszczególnych widoków aplikacji.

---

## 2. Zakres Prac i Struktura Plików

1. **Globalny stan aktywnego miesiąca (`domains/shared/data`):**
   - `src/app/domains/shared/data/active-month.store.ts` – serwis stanu na Signals przechowujący wybrany `YearMonth` (domyślnie bieżący miesiąc), z akcjami `previousMonth()`, `nextMonth()`, `setMonth(ym)` oraz `isCurrentMonth = computed(...)`.

2. **Wspólne komponenty prezentacyjne (`domains/shared/ui-*` – Dumb Components):**
   - `src/app/domains/shared/ui-month-picker/month-picker.component.ts` (+ `.html`, `.scss`) – przełącznik `< Grudzień 2026 >` z przyciskiem szybkiego powrotu do bieżącego miesiąca ("Dziś"). Komunikacja wyłącznie przez `input()` i `output()`.
   - `src/app/domains/shared/ui-money-display/money-display.component.ts` – spójne wyświetlanie kwot w PLN (opcjonalne kolorowanie na zielono/czerwono/neutralnie, oznaczenie kwoty szacunkowej `~`).
   - `src/app/domains/shared/ui-shell/app-shell.component.ts` (+ `.html`, `.scss`) – responsywny kontener układu strony:
     - **Desktop (`>= 960px`):** stały lewy `mat-sidenav` z logo aplikacji, nawigacją i statusem pamięci lokalnej + górny pasek narzędziowy z `app-month-picker`.
     - **Mobile (`< 960px`):** górny pasek z `app-month-picker` + dolny pasek nawigacji (`bottom-nav`) z 5 głównymi sekcjami, łatwy w obsłudze kciukiem.

3. **Routing główny i widoki zastępcze (placeholders pod kolejne zadania):**
   - `src/app/app.routes.ts` – skonfigurowanie tras lazy-loaded (`loadComponent`):
     - `/dashboard` – Pulpit i Analityka
     - `/budget` – Budżet i Podział Kosztów (Przychody, Proporcje, Opłaty)
     - `/schedule` – Harmonogram Wpłat ("Co, gdzie i do kiedy")
     - `/tricount` – Wydatki Wspólne i Rozliczenia (Tricount)
     - `/household` – Osoby, Konta i Kategorie
     - `/settings` – Ustawienia i Backup JSON
     - przekierowanie `'' -> '/budget'` (lub `/dashboard`).
   - `src/app/app.ts` / `src/app/app.html` – podpięcie `app-shell` i `<router-outlet />`.

---

## 3. Szczegóły Implementacyjne

- Użyj `BreakpointObserver` z `@angular/cdk/layout` zamienionego na Signal (`toSignal` z `@angular/core/rxjs-interop`) wyłącznie w komponencie kontenera/roota (lub przekaż `isMobile = input.required<boolean>()` do czystego komponentu `AppShellComponent`, aby zachować w 100% czystość warstwy `ui-shell` bez wstrzykiwania serwisów!).
- W `AppShellComponent` zastosuj wyłącznie nowy control flow (`@if`, `@for (item of navItems(); track item.route)`).
- Zadbaj o dostępność klawiaturową i atrybuty `aria-label` (weryfikowane przez `angular.configs.templateAccessibility` w `eslint.config.js`).

---

## 4. Kryteria Akceptacji

- [ ] Na szerokim oknie (macOS Desktop) wyświetla się boczne menu nawigacyjne, a na wąskim oknie (`< 960px`) dolny pasek nawigacji.
- [ ] Zmiana miesiąca w nagłówku (`<` / `>`) natychmiast aktualizuje signal `activeMonth()` w `ActiveMonthStore`.
- [ ] Komponenty w folderach `ui-*` nie używają `inject()` i komunikują się wyłącznie przez `input()` oraz `output()`.
- [ ] Wszystkie ścieżki routingu działają poprawnie bez przeładowania strony.

## 5. Pętla Weryfikacji

```bash
npm run lint
npx prettier --write .
npm run build
```
