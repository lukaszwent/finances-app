# 01. Architektura Techniczna i Stack (Angular 22 + Local-First)

## 1. Dobór Technologii i Uzasadnienie

Projekt bazuje na już zainicjalizowanym w repozytorium fundamencie **Angular 22** i rozwija go w architekturze **Local-First Single Codebase** (jeden kod źródłowy obsługujący przeglądarkę/PWA, natywny Desktop na macOS oraz w przyszłości aplikację mobilną).

| Warstwa                      | Technologia                                                                      | Uzasadnienie                                                                                                                                                                                                        |
| :--------------------------- | :------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Framework UI**             | **Angular 22** (Standalone, `ssr: false`)                                        | Brak `NgModules`, nowoczesny builder `@angular/build:application` (esbuild/Vite), szybka kompilacja do statycznych plików idealnych pod PWA, Tauri i Capacitor.                                                     |
| **Stan i Reaktywność**       | **Angular Signals** (`signal`, `computed`, `effect`, `input`, `output`, `model`) | Natychmiastowe, deterministyczne przeliczanie proporcji budżetu, dopłat na konto wspólne i salda Tricount bez złożonych łańcuchów RxJS w warstwie prezentacji.                                                      |
| **Szablony**                 | **Nowy Control Flow** (`@if`, `@for ... track`, `@switch`)                       | Lepsza wydajność, czytelność i pełna zgodność z regułami ESLint w projekcie.                                                                                                                                        |
| **Komponenty UI & Styl**     | **Angular Material 22** + **SCSS (Mobile-First)**                                | Gotowe, dostępne (a11y) komponenty formularzy, tabel, dialogów i nawigacji. Projektowanie _mobile-first_ gwarantuje, że ten sam interfejs świetnie działa w oknie na macOS i na ekranie smartfona.                  |
| **Baza Local-First**         | **Dexie.js 4** (IndexedDB)                                                       | Asynchroniczna, transakcyjna baza danych wbudowana w każdy silnik przeglądarkowy i WebView (macOS WebKit w Tauri, iOS WKWebView, Android WebView). Znacznie pojemniejsza i bezpieczniejsza niż `localStorage`.      |
| **Granice Architektury**     | **@softarc/eslint-plugin-sheriff** (`enableBarrelLess: true`)                    | Automatyczne wymuszanie izolacji domen i kierunku zależności warstw na etapie `npm run lint`.                                                                                                                       |
| **Desktop (macOS)**          | **Tauri v2**                                                                     | Opakowuje statyczny build Angulara w natywną aplikację `.app` / `.dmg` na macOS (~10 MB zamiast ~250 MB w Electronie), korzystając z systemowego WebKit i zapewniając dostęp do natywnego okna oraz systemu plików. |
| **Offline / Instalacja Web** | **@angular/service-worker (PWA)**                                                | Już zainstalowany w projekcie (`ngsw-config.json`). Pozwala na pracę offline i szybką instalację na telefonie ("Dodaj do ekranu głównego") jeszcze przed wdrożeniem natywnego Capacitora.                           |
| **Przyszły Mobile**          | **Capacitor** (poza MVP)                                                         | Pozwala zamienić ten sam folder `dist/finances-app/browser` w natywny projekt Xcode (iOS) i Android Studio (Android).                                                                                               |
| **Testy Jednostkowe**        | **Vitest 5**                                                                     | Szybkie testy logiki algorytmów groszowych, podziału rachunków, zmiennego prądu i salda Tricount.                                                                                                                   |

---

## 2. Architektura Domenowa (DDD + Sheriff Barrel-Less)

Projekt stosuje architekturę modułową opartą na domenach biznesowych w `src/app/domains/<domena>` oraz ścisłym podziale na 4 warstwy: `feature-*`, `ui-*`, `data`, `util-*`.

```mermaid
flowchart TD
    subgraph Domain["Domena Biznesowa (src/app/domains/budget)"]
        F1["feature-overview"]
        F2["feature-obligations"]
        F3["feature-schedule"]
        UI1["ui-allocation-board"]
        UI2["ui-schedule-timeline"]
        DATA["data (Repositories + Signal Stores)"]
        UTIL["util-allocation (Czysta matematyka)"]
    end

    subgraph Shared["Domena Współdzielona (src/app/domains/shared)"]
        SDATA["data (FinancesDatabase Dexie, Słowniki, ActiveMonthStore)"]
        SUI["ui-shell, ui-money, ui-month-picker"]
        SUTIL["util-money, util-date"]
    end

    F1 --> UI1
    F1 --> DATA
    F1 --> UTIL
    F3 --> UI2
    F3 --> DATA
    UI1 --> UTIL
    UI1 -.->|"tylko interfejsy modeli"| DATA
    DATA --> UTIL

    F1 --> SUI
    F1 --> SDATA
    DATA --> SDATA
    UI1 --> SUI
```

### Mapa Domen Projektu

1. **`domains/shared` (`domain:shared`)** – Rdzeń współdzielony przez wszystkie domeny:
   - `data`: Instancja bazy Dexie (`FinancesDatabase`), bazowy interfejs `BaseEntity` (`id: string`, `updatedAt: number`, `deletedAt?: number | null`), `ActiveMonthStore` (aktualnie wybrany miesiąc `YYYY-MM`), współdzielone repozytoria słownikowe (`MemberRepository`, `PaymentAccountRepository`, `CategoryRepository`).
   - `ui-shell`: Responsywny układ aplikacji (boczny pasek nawigacji na Desktopie macOS, dolny pasek nawigacji na wąskich ekranach mobilnych, przełącznik miesiąca w nagłówku).
   - `ui-common`: Komponenty prezentacyjne kwot, statusów płatności, pustych stanów i dialogów potwierdzenia.
   - `util-money` & `util-date`: Bezpieczne operacje na groszach (`Cents`), formatowanie waluty `PLN`, obsługa kluczy miesięcy `YYYY-MM`.
2. **`domains/household` (`domain:household`)** – Konfiguracja Gospodarstwa Domowego:
   - `feature-setup`: Zarządzanie dwoma partnerami (imiona, kolory/awatary), kontami i odbiorcami przelewów ("gdzie wpłacać": konta osobiste, Konto Wspólne, zewnętrzni odbiorcy jak Wspólnota czy dostawca prądu) oraz kategoriami wydatków.
   - `feature-onboarding`: Kreator pierwszego uruchomienia aplikacji.
   - `ui-member-card`, `ui-account-form`.
3. **`domains/budget` (`domain:budget`)** – Plan Budżetu, Proporcje, Zmienny Prąd i Harmonogram Wpłat:
   - `data`: `BudgetRepository` (`DexieBudgetRepository`), `BudgetStore` oparty o Signals.
   - `util-allocation`: Algorytm proporcji przychodów, silnik optymalnego przypisania opłat do osób + wyliczania wpłat na Konto Wspólne, kalkulator korekt dla kosztów zmiennych (prąd).
   - `feature-overview`: Widok główny podziału budżetu na wybrany miesiąc (przychody Osoby A i B, suwak/pasek proporcji, tablica kto za co płaci i ile przelewa na Konto Wspólne).
   - `feature-obligations`: Zarządzanie szablonami zobowiązań stałych (kredyt, ubezpieczenie, wspólnota), zmiennych (prąd) i pul wspólnych (jedzenie).
   - `feature-schedule`: Kalendarz terminów ("Co, kto, gdzie i do kiedy"), oznaczanie opłacenia rachunków, wpisywanie kwoty z faktury za prąd oraz kontrola płynności przed dniem wypłaty.
   - `ui-ratio-card`, `ui-allocation-board`, `ui-obligation-dialog`, `ui-schedule-list`.
4. **`domains/tricount` (`domain:tricount`)** – Bieżące Wydatki Wspólne i Rozliczenia Długów:
   - `data`: `TricountRepository` (`DexieTricountRepository`), `TricountStore`.
   - `util-balance`: Kalkulator 5 trybów podziału pojedynczego wydatku (`EQUAL`, `PROPORTIONAL`, `EXACT`, `PERCENTAGE`, `FULL_FOR_OTHER`), obsługa płatności z kont osobistych oraz z Konta Wspólnego, wyliczanie salda netto ("Kto komu ile jest winien").
   - `feature-expenses`: Lista wydatków ad-hoc, formularz szybkiego dodawania kosztu, baner salda i przycisk rozliczenia długu ("Settle up").
   - `ui-balance-banner`, `ui-expense-dialog`, `ui-expense-item`, `ui-settle-dialog`.
5. **`domains/analytics` (`domain:analytics`)** – Dashboard i Śledzenie Finansów:
   - `data`: `AnalyticsRepository` (`DexieAnalyticsRepository` – projekcje tylko-do-odczytu z `FinancesDatabase`).
   - `util-metrics`: Agregacje Plan vs Wykonanie, struktura kosztów wg kategorii, historia rachunków zmiennych (np. trend opłat za prąd), stopa oszczędności.
   - `feature-dashboard`: Przekrojowy pulpit finansów gospodarstwa domowego.
   - `ui-kpi-cards`, `ui-category-breakdown`, `ui-variable-bill-chart`.
6. **`domains/settings` (`domain:settings`)** – Backup Local-First i Konfiguracja Systemowa:
   - `data`: `BackupRepository` (`DexieBackupRepository` – pełny zrzut i transakcyjny odczyt JSON).
   - `feature-settings`: Eksport/import danych `.json`, generator danych demonstracyjnych, status trwałej pamięci (`navigator.storage.persist()`), przełącznik motywu Jasny/Ciemny.
   - `ui-backup-card`.

---

## 3. Reguły Zależności Sheriff (`sheriff.config.ts`)

W projekcie obowiązuje tryb **Barrel-Less (`enableBarrelLess: true`)**:

1. **Zakaz plików `index.ts`:** Wszystkie importy wskazują bezpośrednio na docelowy plik (np. `../data/budget.repository`).
2. **Prywatność przez folder `internal/`:** Elementy pomocnicze używane wyłącznie wewnątrz konkretnego modułu (np. wewnątrz `feature-overview`) umieszczamy w `feature-overview/internal/...`. Sheriff automatycznie blokuje ich importowanie spoza tego modułu.
3. **Izolacja domen:** Domena `budget` **nigdy** nie importuje kodu z `tricount`, `analytics` ani `household`. Komunikacja między domenami odbywa się wyłącznie poprzez warstwę `domains/shared/data` (wspólna baza IndexedDB, aktywny miesiąc, słowniki członków/kont/kategorii).

> [!IMPORTANT]
> **Uwaga implementacyjna do Zadania 01 (`sheriff.config.ts`):**
> Obecny plik `sheriff.config.ts` definiuje `'type:data': ['type:util']` oraz `'type:ui': ['type:data', 'type:util']`. Aby moduł `domains/budget/data` mógł zaimportować klasę `FinancesDatabase` z `domains/shared/data`, a `domains/budget/ui-*` mógł użyć wspólnych komponentów z `domains/shared/ui-*` (przy jednoczesnym zachowaniu pełnej blokady importów między różnymi domenami biznesowymi dzięki regule `'domain:*': [sameTag, 'domain:shared']`), w Zadaniu 01 doprecyzujemy reguły `depRules` w `sheriff.config.ts`:
>
> - `'type:ui': ['type:ui', 'type:data', 'type:util']`
> - `'type:data': ['type:data', 'type:util']`
> - `'type:util': ['type:util']` (lub `[]` dla całkowicie samowystarczalnych modułów `util-*`)
>   oraz dodamy obsługę aliasu/ścieżki `shared`, aby pokrywała się w 100% z konwencją projektu.

---

## 4. Wzorzec Danych Local-First i Gotowość pod Backend

Komponenty (`feature-*`, `ui-*`) oraz serwisy stanu **nie mogą bezpośrednio wywoływać API `Dexie` ani `localStorage`**.

Każdy dostęp do danych realizowany jest przez **abstrakcyjne repozytorium Angular DI**:

```typescript
// src/app/domains/tricount/data/tricount.repository.ts
export abstract class TricountRepository {
  abstract getExpensesByMonth(yearMonth: YearMonth): Promise<SharedExpense[]>;
  abstract saveExpense(expense: SharedExpense): Promise<void>;
  abstract softDeleteExpense(id: string, deletedAt: number): Promise<void>;
}
```

W fazie MVP w `app.config.ts` (lub providerach domeny) podpinamy implementację lokalną:

```typescript
{ provide: TricountRepository, useClass: DexieTricountRepository }
```

### Dlaczego ten wzorzec ułatwi późniejszą integrację z Backendem i Mobile?

1. **Identyfikatory UUID (`crypto.randomUUID()`):** Rekordy tworzone offline na komputerze macOS i później na telefonie nigdy nie wywołają kolizji kluczy głównych (`id`), co jest częstym problemem przy `autoIncrement` (`1, 2, 3...`).
2. **Znaczniki czasu `updatedAt: number` oraz `deletedAt: number | null`:** Zamiast fizycznego kasowania wierszy (lub obok niego w logu zmian), zapisujemy znacznik czasu w milisekundach UTC (`Date.now()`). Przyszły moduł synchronizacji z backendem wyśle na serwer wyłącznie rekordy, gdzie `updatedAt > lastSyncedAt` (strategia Delta Sync / Last-Write-Wins).
3. **Brak zmian w UI przy przejściu na Backend:** Po napisaniu API wystarczy dopisać `HttpTricountRepository` lub `SyncingDexieTricountRepository` (który nadal czyta błyskawicznie z lokalnego Dexie.js, a w tle synchronizuje zmiany z serwerem REST/WebSocket) i podmienić provider w DI.

---

## 5. Standardy Kodowania i Obowiązkowa Pętla Weryfikacji

W całym projekcie bezwzględnie obowiązują zasady:

- **Komponenty:** wyłącznie `standalone: true` (domyślne w Angular 22), `ChangeDetectionStrategy.OnPush`, komunikacja wyłącznie przez `input()`, `output()`, `model()`.
- **Komponenty `ui-*` (Dumb):** czyste komponenty prezentacyjne – **całkowity zakaz wstrzykiwania serwisów i repozytoriów (`inject()`)** poza narzędziami ściśle prezentacyjnymi formularzy/dialogów, jeśli nie naruszają czystości warstwy.
- **Pętla weryfikacji po każdym zadaniu:**
  1. `npm run lint` – sprawdza reguły Angulara, TypeScripta i granice architektoniczne Sheriff.
  2. `npx prettier --write .` – ujednolica formatowanie plików `.ts`, `.html`, `.scss`, `.md`.
  3. `npm run build` – potwierdza produkcyjną kompilację aplikacji i budżety rozmiarów paczek.
  4. `npm test -- --run` (Vitest) – weryfikuje poprawność testów jednostkowych logiki finansowej.
