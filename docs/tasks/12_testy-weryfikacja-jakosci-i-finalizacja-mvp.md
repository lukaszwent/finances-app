# Zadanie 12: Kompleksowe Testy Jakości, Audyt Architektury i Finalizacja MVP

## 1. Cel Zadania

Końcowa weryfikacja całego MVP przed rozpoczęciem codziennego użytkowania aplikacji przez dwie osoby: domknięcie pokrycia testami jednostkowymi i integracyjnymi logiki finansowej, sprawdzenie scenariusza end-to-end na pełnym cyklu wielomiesięcznym, audyt granic architektonicznych ESLint Sheriff, dostępności (a11y) oraz budżetów wydajnościowych.

---

## 2. Zakres Prac

1. **Testy scenariuszowe pełnego cyklu wielomiesięcznego (Vitest):**
   - Utworzenie testu integracyjnego warstwy logiki i store'ów symulującego 3 kolejne miesiące życia pary:
     - **Miesiąc 1:** Konfiguracja 2 osób (`9 000 zł` i `6 000 zł` -> `60/40`), kredyt `3 500 zł`, ubezpieczenie `200 zł`, wspólnota `800 zł`, prąd prognozowany `300 zł`, konto wspólne `2 200 zł`. Weryfikacja wpłat (`500 zł` i `1 700 zł`), przyjście wyższej faktury za prąd (`350 zł`), korekta różnicy w Tricount, 5 zakupów spożywczych i prywatnych oraz częściowe rozliczenie długu.
     - **Miesiąc 2:** Przejście na kolejny miesiąc, premia u Osoby 2 zmieniająca proporcję dochodów, zmiana stawki czynszu do wspólnoty na przyszłe miesiące (sprawdzenie, że Miesiąc 1 pozostał nienaruszony!), miesiąc bez faktury za prąd w cyklu dwumiesięcznym (`0 zł`), pełne rozliczenie salda Tricount do `0,00 zł`.
     - **Miesiąc 3:** Eksport całego stanu do obiektu backupu JSON, wyczyszczenie bazy i odtworzenie z backupu – asercja 100% zgodności wszystkich wyliczeń.

2. **Audyt Architektoniczny i Jakości Kodu:**
   - Weryfikacja braku jakiegokolwiek pliku `index.ts` w `src/app/domains/` (`find src/app/domains -name "index.ts"` musi zwrócić pusty wynik).
   - Weryfikacja braku użycia `@Input`, `@Output`, `*ngIf`, `*ngFor`, `*ngSwitch`, `NgModule` w całym `src/`.
   - Weryfikacja, że żaden komponent w katalogach `ui-*` nie wstrzykuje repozytoriów ani serwisów stanu.
   - Weryfikacja, że każde repozytorium implementuje klasę abstrakcyjną, a każda zapisywana encja posiada `id` (UUID) i aktualizowany `updatedAt`.

3. **Dopracowanie UX i Dokumentacji Użytkowej:**
   - Aktualizacja głównego pliku `README.md` w katalogu głównym repozytorium o krótką instrukcję uruchomienia aplikacji w trybie Web (`npm start`), Desktop macOS (`npm run tauri:dev` / `npm run tauri:build`) oraz uruchamiania testów.

---

## 3. Kryteria Akceptacji Finalnego MVP

- [ ] Wszystkie testy Vitest przechodzą na zielono (`0 failed`).
- [ ] `npm run lint` przechodzi z `0 errors` i `0 warnings` (w tym pełna walidacja `@softarc/eslint-plugin-sheriff` oraz `templateAccessibility`).
- [ ] `npm run build` buduje produkcyjną paczkę z Service Workerem bez przekroczenia limitu budżetu bundla w `angular.json`.
- [ ] Aplikacja płynnie obsługuje zarówno szeroki ekran desktopowy macOS, jak i wąski widok mobilny (`375px`).

## 4. Końcowa Pętla Weryfikacji

```bash
npm test -- --run
npm run lint
npx prettier --write .
npm run build
```
