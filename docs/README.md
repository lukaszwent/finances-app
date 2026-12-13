# Dokumentacja Projektu: Finances App (Budżet Domowy Pary + Tricount)

## 1. Wizja i Cel Aplikacji

**Finances App** to wieloplatformowa aplikacja typu **Local-First** (Desktop macOS, Web/PWA, z gotowością do przeniesienia na iOS/Android przez Capacitor oraz późniejszej synchronizacji z backendem), zaprojektowana dla **dwóch osób prowadzących wspólne gospodarstwo domowe**.

Aplikacja łączy w jednym spójnym narzędziu cztery kluczowe obszary, które zazwyczaj wymagają osobnych arkuszy kalkulacyjnych i kilku aplikacji:

1. **Inteligentny podział kosztów stałych i zmiennych wg proporcji przychodów** – zamiast dzielić każdy przelew na pół albo ręcznie liczyć procenty w Excelu, aplikacja wylicza udział każdej osoby na podstawie jej przychodów w danym miesiącu i **przypisuje całe konkretne opłaty do konkretnych osób** (np. Osoba A opłaca kredyt i ubezpieczenie, Osoba B opłaca wspólnotę i prąd, a wyliczone reszty obie osoby przelewają na Konto Wspólne na jedzenie i bieżące zakupy).
2. **Elastyczna obsługa rachunków zmiennych (np. prąd, gaz, rozliczenia mediów)** – możliwość planowania miesiąca na podstawie prognozy, cyklu 1- lub 2-miesięcznego bądź stałej rezerwy miesięcznej, a następnie aktualizacji kwoty po otrzymaniu faktury z automatycznym przeliczeniem różnicy.
3. **Harmonogram finansowy ("Kto, co, ile, gdzie i do kiedy wpłaca")** – przejrzysta oś czasu terminów wpływów wypłat oraz terminów opłat wraz ze wskazaniem konta docelowego/sposobu płatności i ostrzeżeniem o płynności finansowej (cashflow przed wypłatą).
4. **Rozliczenia wydatków bieżących w stylu Tricount + Śledzenie finansów** – szybkie wpisywanie codziennych zakupów i wydatków ad-hoc (kto płacił, z jakiego konta, jak dzielimy: 50/50, proporcjonalnie wg dochodów, kwotowo lub 100% za drugą osobę), bieżące saldo kto komu ile jest winien, historia zwrotów oraz analityka wszystkich wydatków gospodarstwa domowego.

---

## 2. Życiowy Przykład Działania (Case Study)

Załóżmy, że gospodarstwo domowe tworzą dwie osoby w grudniu (`2026-12`):

### Krok 1: Przychody i wyznaczenie proporcji

| Osoba       | Przychód netto w miesiącu | Termin wpływu        | Wyliczony udział w budżecie |
| :---------- | ------------------------: | :------------------- | --------------------------: |
| **Osoba A** |             `9 000,00 zł` | do 10. dnia miesiąca |                  **60,00%** |
| **Osoba B** |             `6 000,00 zł` | do 10. dnia miesiąca |                  **40,00%** |
| **Razem**   |        **`15 000,00 zł`** | —                    |                 **100,00%** |

### Krok 2: Wspólne koszty w danym miesiącu

| Pozycja kosztowa       | Typ kosztu                        |  Kwota w miesiącu | Termin płatności  | Gdzie / Jak płacone           |
| :--------------------- | :-------------------------------- | ----------------: | :---------------- | :---------------------------- |
| **Kredyt hipoteczny**  | Stały (aktualizowany okresowo)    |     `3 500,00 zł` | do 10. dnia mies. | Autopobranie z konta Osoby A  |
| **Ubezpieczenie**      | Stały                             |       `200,00 zł` | do 15. dnia mies. | Przelew / karta Osoby A       |
| **Wspólnota (czynsz)** | Stały (aktualizowany okresowo)    |       `800,00 zł` | do 10. dnia mies. | Przelew na rachunek Wspólnoty |
| **Prąd**               | **Zmienny** (prognoza -> faktura) |       `300,00 zł` | do 24. dnia mies. | eBOK dostawcy energii         |
| **Jedzenie i dom**     | Pula na Konto Wspólne             |     `2 200,00 zł` | do 11. dnia mies. | Wpłata na Konto Wspólne pary  |
| **Suma kosztów**       | —                                 | **`7 000,00 zł`** | —                 | —                             |

### Krok 3: Wynik algorytmu "Sensownego Podziału"

Z proporcji `60% : 40%` przy łącznych kosztach `7 000,00 zł` wynika docelowe obciążenie:

- **Osoba A (60%)** powinna ponieść łącznie: **`4 200,00 zł`**
- **Osoba B (40%)** powinna ponieść łącznie: **`2 800,00 zł`**

Zamiast dzielić każdy z 5 rachunków na dwa przelewy, aplikacja układa plan obowiązków:

- **Osoba A płaci bezpośrednio:**
  - Kredyt hipoteczny: `3 500,00 zł` (do 10.12, automat z konta Osoby A)
  - Ubezpieczenie: `200,00 zł` (do 15.12)
  - **Wpłata na Konto Wspólne:** `500,00 zł` (do 11.12)
  - _Suma wydatków Osoby A:_ `3 500 + 200 + 500 = 4 200,00 zł` (**dokładnie 60%**)
- **Osoba B płaci bezpośrednio:**
  - Wspólnota mieszkaniowa: `800,00 zł` (do 10.12, rachunek Wspólnoty)
  - Prąd (szacunek, potem faktura): `300,00 zł` (do 24.12, eBOK)
  - **Wpłata na Konto Wspólne:** `1 700,00 zł` (do 11.12)
  - _Suma wydatków Osoby B:_ `800 + 300 + 1 700 = 2 800,00 zł` (**dokładnie 40%**)
- **Konto Wspólne otrzymuje:** `500,00 zł + 1 700,00 zł = 2 200,00 zł` na zakupy spożywcze i codzienne wydatki.

> [!TIP]
> Co jeśli 20. dnia miesiąca przyjdzie prawdziwa faktura za prąd na kwotę `350,00 zł` zamiast prognozowanych `300,00 zł` (czyli o `+50,00 zł` więcej)?
> Osoba B opłaca całą fakturę `350,00 zł`. Ponieważ udział Osoby B w dodatkowych `50,00 zł` to `20,00 zł` (40%), a Osoby A to `30,00 zł` (60%), aplikacja albo skoryguje jeszcze niewykonaną wpłatę na Konto Wspólne, albo – jeśli wpłaty na Konto Wspólne już wyszły – automatycznie dopisze w module **Tricount**, że Osoba A jest winna Osobie B `30,00 zł` korekty za prąd!

---

## 3. Zakres MVP vs Rozwój Poza MVP (Post-MVP)

### Zakres MVP (Faza `0_feature` – Local-First Desktop & PWA)

- Konfiguracja 2 członków gospodarstwa domowego, słownika kont/odbiorców płatności ("gdzie wpłacać") oraz kategorii wydatków.
- Zarządzanie przychodami obu osób z datami wypłat i wyliczaniem proporcji w ujęciu miesięcznym.
- Szablony kosztów stałych, zmiennych (prąd – prognoza/faktura, cykl 1- lub 2-miesięczny, rezerwa) oraz pul wpłacanych na Konto Wspólne, z historią zmian kwot w kolejnych miesiącach.
- Interaktywny silnik podziału kosztów (automatyczna propozycja + możliwość ręcznego przypięcia konkretnego rachunku do danej osoby).
- Kalendarz / harmonogram wpłat z kontrolą terminów, miejsc wpłat, oznaczaniem płatności jako zrealizowanych (`PAID`) i weryfikacją cashflow.
- Moduł **Tricount** (wydatki ad-hoc z kont osobistych lub konta wspólnego, 5 trybów podziału, kalkulator salda długu i rozliczenia "Settle up").
- Dashboard analityczny (Przychody vs Koszty, Plan vs Wykonanie, wydatki wg kategorii i osób).
- Pełna pamięć lokalna w **IndexedDB (Dexie.js)** + eksport/import bazy danych do pliku `.json` (backup i przenoszenie danych między urządzeniami).
- Działanie jako natywna aplikacja desktopowa na **macOS (Tauri v2)** oraz instalowalna aplikacja **PWA** (działająca offline).

### Poza MVP (Faza `1_cloud_and_mobile`)

- **Integracja z Backendem i Synchronizacja (Cloud Sync):** uwierzytelnianie pary, synchronizacja delta oparta o `UUID` + `updatedAt` + `deletedAt` pomiędzy dwoma telefonami i komputerami w czasie rzeczywistym (np. NestJS / Supabase / PostgreSQL).
- **Natywna aplikacja mobilna (iOS / Android):** opakowanie tego samego buildu Angulara w **Capacitor** (App Store / TestFlight / APK) z natywnymi powiadomieniami lokalnymi przypominającymi o nadchodzącym terminie płatności.
- **Import CSV z banków i załączniki PDF/zdjęć faktur** (np. podpięcie PDF-a z fakturą za prąd lub zdjęcia paragonu w Tricount).

---

## 4. Spis Dokumentacji

1. [01-architektura-i-stack.md](./01-architektura-i-stack.md) – Stack technologiczny (Angular 22, Signals, Angular Material, Dexie.js), podział na izolowane domeny biznesowe (DDD + ESLint Sheriff `enableBarrelLess: true`) oraz wzorzec abstrakcyjnych repozytoriów gotowych pod przyszły backend.
2. [02-model-danych-i-algorytmy.md](./02-model-danych-i-algorytmy.md) – Dokładny schemat tabel i encji, arytmetyka groszowa, wzory matematyczne podziału kosztów, obsługa zmiennego prądu oraz silnik salda Tricount.
3. [03-macos-desktop-pwa-mobile.md](./03-macos-desktop-pwa-mobile.md) – Przewodnik dla programisty Angulara na macOS: instalacja narzędzi (Rust + Tauri v2), budowanie aplikacji desktopowej `.app`/`.dmg`, PWA oraz ścieżka przeniesienia projektu na telefon (Capacitor).
4. [Mapa zadań implementacyjnych MVP (`docs/tasks/0_feature`)](./tasks/0_feature/00_indeks-zadan-mvp.md) – Kompletny, ponumerowany podział prac na zadania krok po kroku.
