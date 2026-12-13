# Mapa Zadań Implementacyjnych MVP (`0_feature`)

Ten katalog zawiera kompletny, ponumerowany plan budowy aplikacji **Finances App** (MVP Local-First Desktop macOS + PWA, z architekturą gotową pod Mobile i Backend).

Każde zadanie zaprojektowano jako zamknięty, weryfikowalny przyrost funkcjonalny zgodny z regułami z [GEMINI.MD](../../../GEMINI.MD) oraz dokumentacją w [`/docs`](../../README.md).

---

## Kolejność Realizacji i Zależności

```mermaid
flowchart TD
    T01["01. Fundament Architektury Sheriff, Dexie.js i Util-Money"] --> T02["02. App Shell, Nawigacja Mobile-First i Wybór Miesiąca"]
    T02 --> T03["03. Gospodarstwo Domowe: 2 Osoby, Konta ('Gdzie wpłacać'), Kategorie i Onboarding"]
    T03 --> T04["04. Budżet: Przychody 2 Osób, Terminy Wypłat i Kalkulator Proporcji"]
    T03 --> T05["05. Budżet: Szablony Kosztów Stałych, Pul Wspólnych i Zmiennego Prądu"]
    T04 --> T06["06. Silnik Optymalnego Podziału Kosztów i Wpłat na Konto Wspólne"]
    T05 --> T06
    T06 --> T07["07. Harmonogram Płatności ('Co, Kto, Gdzie i Do Kiedy') + Cashflow"]
    T04 --> T08["08. Moduł Tricount: Wydatki Bieżące, 5 Trybów Podziału i Rozliczenia Długów"]
    T07 --> T09["09. Dashboard i Analityka: Śledzenie Finansów, Plan vs Wykonanie"]
    T08 --> T09
    T09 --> T10["10. Backup Local-First: Eksport/Import JSON, Dane Demo i Gotowość pod Sync"]
    T10 --> T11["11. Desktop macOS (Tauri v2), Konfiguracja PWA Offline i Przygotowanie pod Mobile"]
    T11 --> T12["12. Testy E2E/Unit, Audyt Architektury i Finalizacja MVP"]
    T12 --> T13["13. Uproszczenia Biblioteczne i Hooki Dexie.js"]
```

---

## Lista Zadań

|   Nr   | Plik zadania                                                                                                               | Domena główna         | Krótki opis                                                                                                                                                                  |
| :----: | :------------------------------------------------------------------------------------------------------------------------- | :-------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **01** | ~~01_konfiguracja-architektury-sheriff-i-bazy-dexie.md~~ _(ukończone)_                                                     | `shared`              | Doprecyzowanie reguł `sheriff.config.ts`, konfiguracja Angular Material, baza `FinancesDatabase` (Dexie.js), kontrakty UUID + `updatedAt`, arytmetyka groszowa `util-money`. |
| **02** | [02_shell-aplikacji-nawigacja-i-kontekst-miesiaca.md](./02_shell-aplikacji-nawigacja-i-kontekst-miesiaca.md)               | `shared`              | Responsywny układ aplikacji (Sidebar na Desktopie / Bottom Nav na telefonie), globalny `ActiveMonthStore` (`YYYY-MM`) na Signals, routing domenowy.                          |
| **03** | [03_domena-gospodarstwa-osoby-konta-kategorie-onboarding.md](./03_domena-gospodarstwa-osoby-konta-kategorie-onboarding.md) | `household`, `shared` | Konfiguracja 2 partnerów, słownik kont osobistych, Konta Wspólnego i zewnętrznych odbiorców ("gdzie wpłacać"), kategorie kosztów i kreator startowy.                         |
| **04** | [04_budzet-przychody-i-kalkulator-proporcji.md](./04_budzet-przychody-i-kalkulator-proporcji.md)                           | `budget`              | Zarządzanie przychodami obu osób z dniem wpływu, korekty miesięczne/premie, wyliczanie proporcji udziałów (np. 60% / 40%) oraz ręczne nadpisanie proporcji.                  |
| **05** | [05_budzet-szablony-kosztow-stalych-i-zmiennego-pradu.md](./05_budzet-szablony-kosztow-stalych-i-zmiennego-pradu.md)       | `budget`              | Szablony zobowiązań (kredyt, ubezpieczenie, wspólnota, jedzenie) oraz 3 strategie obsługi zmiennych rachunków (prąd: prognoza -> faktura, cykl 1/2-mies., rezerwa).          |
| **06** | [06_silnik-optymalnego-podzialu-kosztow.md](./06_silnik-optymalnego-podzialu-kosztow.md)                                   | `budget`              | Algorytm przypisujący kto płaci za jakie rachunki i wyliczający dokładne dopłaty na Konto Wspólne / przelew wyrównujący + interaktywna tablica podziału.                     |
| **07** | [07_harmonogram-wplat-terminy-i-cashflow.md](./07_harmonogram-wplat-terminy-i-cashflow.md)                                 | `budget`              | Widok osi czasu i checklisty miesiąca ("Kto, ile, gdzie i do kiedy"), oznaczanie `PAID`, aktualizacja faktury za prąd z korektą różnicy, kontrola płynności przed wypłatą.   |
| **08** | [08_tricount-wydatki-biezace-i-saldo-dlugow.md](./08_tricount-wydatki-biezace-i-saldo-dlugow.md)                           | `tricount`            | Wpisywanie wydatków ad-hoc z kont osobistych i Konta Wspólnego, podział 50/50 / wg proporcji budżetu / kwotowo / 100%, kalkulator salda długu i zwroty ("Settle up").        |
| **09** | [09_sledzenie-finansow-dashboard-i-analityka.md](./09_sledzenie-finansow-dashboard-i-analityka.md)                         | `analytics`           | Główny pulpit finansowy: Przychody vs Koszty, Plan vs Wykonanie, struktura wydatków wg kategorii i osób, trend rachunków zmiennych (prąd).                                   |
| **10** | [10_backup-eksport-import-json-i-gotowosc-pod-sync.md](./10_backup-eksport-import-json-i-gotowosc-pod-sync.md)             | `settings`            | Eksport i transakcyjny import całej bazy IndexedDB do pliku `.json`, zestaw danych demonstracyjnych, ustawienia motywu i ochrona pamięci `storage.persist()`.                |
| **11** | [11_aplikacja-desktopowa-macos-tauri-i-pwa.md](./11_aplikacja-desktopowa-macos-tauri-i-pwa.md)                             | Infrastruktura        | Instalacja Rust + Tauri v2 na macOS, konfiguracja `src-tauri`, budowa natywnej aplikacji `.app`/`.dmg`, dopracowanie PWA offline i przygotowanie pod Capacitor.              |
| **12** | [12_testy-weryfikacja-jakosci-i-finalizacja-mvp.md](./12_testy-weryfikacja-jakosci-i-finalizacja-mvp.md)                   | Cały projekt          | Kompleksowy pakiet testów Vitest dla przypadków brzegowych, audyt dostępności, optymalizacja bundla i końcowy przegląd reguł Sheriff.                                        |
| **13** | [13_uproszczenia-biblioteki-i-hooki-dexie.md](./13_uproszczenia-biblioteki-i-hooki-dexie.md)                               | `shared`              | Wdrożenie hooków `creating`/`updating` w `FinancesDatabase`, `big.js` w `util-money`, `date-fns` w `util-date` oraz opcjonalnie `zod` dla walidacji backupu JSON.            |

---

## Globalne Definition of Done (Obowiązkowe dla KAŻDEGO zadania)

Zgodnie z zasadami projektu żadne zadanie nie może zostać zamknięte bez spełnienia wszystkich punktów:

1. **Architektura i Kod:**
   - Wyłącznie **Standalone Components** (`ChangeDetectionStrategy.OnPush`).
   - Stan i komunikacja komponentów wyłącznie na **Angular Signals** (`signal`, `computed`, `effect`, `input`, `output`, `model`).
   - Szablony wyłącznie w nowej składni (`@if`, `@for ... track`, `@switch`).
   - Brak plików `index.ts` (**Barrel-Less**), brak bezpośrednich wywołań `Dexie` lub `localStorage` w komponentach, brak wstrzykiwania serwisów w komponentach warstwy `ui-*`.
   - Wszystkie encje używają `crypto.randomUUID()` oraz posiadają pole `updatedAt: number`.
2. **Pętla Weryfikacji w Terminalu (0 błędów):**
   - `npm run lint`
   - `npx prettier --write .`
   - `npm run build`
   - `npm test -- --run` (dla zadań zawierających logikę domenową / `util-*`).
