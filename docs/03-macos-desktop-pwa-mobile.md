# 03. Środowisko macOS: Desktop (Tauri v2), PWA oraz Przyszły Mobile (Capacitor)

Ten dokument jest praktycznym przewodnikiem dla programisty Angulara pracującego na **macOS**, który pierwszy raz buduje z aplikacji webowej natywną aplikację desktopową oraz planuje jej późniejsze przeniesienie na telefon.

---

## 1. Jak z Jednego Projektu Angular Powstaje Desktop i Mobile?

W tym projekcie **nie piszemy osobnego kodu w Swift, Rust ani Kotlinie dla interfejsu użytkownika**. Cała aplikacja to Twój projekt **Angular 22** (z wyłączonym SSR: `ssr: false`), który po uruchomieniu `npm run build` generuje statyczną paczkę HTML/CSS/JS w folderze:

```text
dist/finances-app/browser/
```

Tę samą paczkę możemy uruchamiać na trzy sposoby:

```mermaid
flowchart LR
    ANG["Kod Angular 22 + Dexie.js\n(src/)"] -->|"npm run build"| DIST["Statyczny Build\n(dist/finances-app/browser)"]
    DIST --> PWA["1. Web / PWA\n(Chrome / Safari 'Dodaj do Docka')"]
    DIST --> TAURI["2. Desktop macOS (Tauri v2)\nNatywny plik .app / .dmg (~10 MB)"]
    DIST --> CAP["3. Mobile iOS & Android (Capacitor)\nProjekt Xcode / Android Studio"]
```

### Dlaczego Tauri v2 zamiast Electrona na macOS?

| Cecha                             | Tauri v2 (Rekomendowane)                                                                                                            | Electron                                                        |
| :-------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------- |
| **Rozmiar pliku `.dmg` / `.app`** | **~8–12 MB**                                                                                                                        | ~200–300 MB                                                     |
| **Zużycie RAM**                   | Bardzo niskie (używa wbudowanego w macOS silnika WebKit)                                                                            | Wysokie (pakuje własną kopię przeglądarki Chromium)             |
| **Integracja z Angular**          | Wskazuje bezpośrednio na `http://localhost:4200` w trybie dev i na `dist/finances-app/browser` w prod                               | Wymaga konfiguracji procesu głównego Node.js i preload skryptów |
| **Czy trzeba pisać kod w Rust?**  | **Nie!** W naszym MVP cała logika i baza Dexie.js działają w Angularze. Rust służy wyłącznie jako gotowy kompilator okna natywnego. | Nie                                                             |

---

## 2. Co Doinstalować na macOS pod Aplikację Desktopową (Tauri v2)

Większość narzędzi prawdopodobnie już masz (Node.js + npm działają w repozytorium). Do budowania natywnego pliku `.app` i instalatora `.dmg` na macOS potrzebujesz tylko dwóch rzeczy:

### Krok 1: Narzędzia kompilatora Apple (Xcode Command Line Tools)

Sprawdź w terminalu:

```bash
xcode-select -p
```

Jeśli nie są zainstalowane, uruchom:

```bash
xcode-select --install
```

### Krok 2: Kompilator Rust (`rustup`) – wymagany przez Tauri CLI

Zainstaluj oficjalnym skryptem (trwa ok. 1–2 minuty):

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"
rustc --version
```

### Krok 3: Dodanie Tauri CLI do projektu Angular (realizowane w Zadaniu 11)

W katalogu projektu zainstalujemy CLI jako `devDependency` i zainicjalizujemy folder `src-tauri/`:

```bash
npm install -D @tauri-apps/cli@^2.0.0
npx tauri init
```

Podczas `npx tauri init` ustawiamy:

- **Web assets path:** `../dist/finances-app/browser`
- **Dev server URL:** `http://localhost:4200`
- **Before dev command:** `npm run start`
- **Before build command:** `npm run build`

Od tego momentu:

- `npm run tauri:dev` – odpala `ng serve` i otwiera natywne okno aplikacji macOS z Hot Reloadem!
- `npm run tauri:build` – kompiluje Angulara produkcyjnie i tworzy gotową aplikację `Finances App.app` oraz instalator `.dmg` w `src-tauri/target/release/bundle/macos/`, którą możesz przeciągnąć do folderu `/Applications` na swoim Macu.

---

## 3. Alternatywa Zero-Install: Instalacja jako PWA (Działa od Razu)

Projekt posiada już skonfigurowany `@angular/service-worker` (`ngsw-config.json`). Oznacza to, że po zbudowaniu wersji produkcyjnej i zaserwowaniu jej przez HTTPS (lub `localhost`):

- **Na macOS:** w Chrome/Brave klikasz ikonę instalacji w pasku adresu (lub w Safari: _Plik -> Dodaj do Docka_). Aplikacja otwiera się we własnym oknie bez paska przeglądarki i działa w 100% offline.
- **Na iPhonie / Androidzie:** otwierasz adres aplikacji w Safari (iOS) lub Chrome (Android) i wybierasz **"Dodaj do ekranu początkowego"**.

---

## 4. Jak Przenieść Aplikację na Telefon w Przyszłości (Capacitor)

Ponieważ od dnia pierwszego stosujemy w projekcie zasady:

1. **Widoki _mobile-first_** (responsywny layout: boczny panel na szerokim ekranie Maca, dolna nawigacja na wąskim ekranie telefonu, obsługa bezpiecznych stref ekranu `env(safe-area-inset-bottom)` dla notcha i paska Home na iPhonie).
2. **Brak zależności od API przeglądarkowych niedostępnych w WebView** oraz brak SSR (`ssr: false`).
3. **Abstrakcyjne repozytoria danych (`abstract class ...Repository`).**

Przeniesienie gotowej aplikacji na telefon sprowadzi się do 4 komend:

```bash
npm install @capacitor/core
npm install -D @capacitor/cli
npx cap init "Finances App" "com.financesapp.local" --web-dir dist/finances-app/browser
```

Następnie:

- **Dla iPhone'a (na Twoim Macu):**
  1. Instalujesz pełny **Xcode** z Mac App Store oraz `brew install cocoapods`.
  2. `npm install @capacitor/ios && npx cap add ios`
  3. `npm run build && npx cap sync ios && npx cap open ios` – otwiera projekt w Xcode gotowy do wgrania kablem/Wi-Fi na Twojego iPhone'a.
- **Dla Androida:**
  1. Instalujesz **Android Studio**.
  2. `npm install @capacitor/android && npx cap add android`
  3. `npm run build && npx cap sync android && npx cap open android`.

---

## 5. Przechowywanie Danych Lokalnych i Bezpieczeństwo w MVP

- **Gdzie fizycznie leżą dane IndexedDB (Dexie.js)?**
  - W aplikacji desktopowej **Tauri na macOS**: w dedykowanym katalogu systemowym użytkownika `~/Library/WebKit/<bundle-identifier>/WebsiteData/IndexedDB/` – dane są trwałe i niezależne od czyszczenia historii w Safari czy Chrome!
  - W przeglądarce / **PWA**: w profilu przeglądarki dla danej domeny. Aplikacja przy starcie wywołuje `navigator.storage.persist()`, prosząc system o ochronę bazy przed automatycznym czyszczeniem pamięci podręcznej.
- **Przenoszenie danych przed powstaniem Backendu:**
  - W Zadaniu 10 budujemy funkcję **Eksport / Import pliku `.json`**. Możesz w 2 sekundy wyeksportować plik `finances-backup-2026-12.json` na Macu (np. na iCloud Drive / AirDrop) i zaimportować go na drugim komputerze lub telefonie.
