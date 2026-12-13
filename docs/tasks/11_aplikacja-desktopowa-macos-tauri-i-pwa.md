# Zadanie 11: Aplikacja Desktopowa macOS (Tauri v2), Dopracowanie PWA Offline i Przygotowanie pod Mobile

## 1. Cel Zadania

Opakowanie aplikacji Angular w **natywną aplikację desktopową na macOS** przy użyciu **Tauri v2** (generującą lekki plik `Finances App.app` oraz instalator `.dmg`), dopracowanie konfiguracji **PWA** (działanie w 100% offline i możliwość instalacji na telefonie bezpośrednio z przeglądarki) oraz sprawdzenie kompatybilności konfiguracji pod przyszłe wdrożenie mobilne przez **Capacitor**.

Szczegółowe tło narzędziowe dla macOS opisano w [`docs/03-macos-desktop-pwa-mobile.md`](../../03-macos-desktop-pwa-mobile.md).

---

## 2. Wymagania Wstępne na macOS (Jednorazowa Instalacja w Systemie)

Przed przystąpieniem do zadania upewnij się, że w systemie macOS zainstalowane są:

1. **Xcode Command Line Tools:**
   ```bash
   xcode-select -p || xcode-select --install
   ```
2. **Rust Toolchain (`cargo` + `rustc`):**
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source "$HOME/.cargo/env"
   rustc --version
   ```

---

## 3. Zakres Prac i Struktura Plików

1. **Konfiguracja Tauri v2 (`src-tauri/`):**
   - Instalacja CLI: `npm install -D @tauri-apps/cli@^2.0.0`
   - Inicjalizacja projektu Tauri: `npx tauri init` z parametrami dopasowanymi do Angular 22 (`@angular/build:application`):
     - `frontendDist`: `"../dist/finances-app/browser"`
     - `devUrl`: `"http://localhost:4200"`
     - `beforeDevCommand`: `"npm run start"`
     - `beforeBuildCommand`: `"npm run build"`
   - Konfiguracja okna macOS w `src-tauri/tauri.conf.json`:
     - Tytuł okna: `"Finances App"`,
     - Domyślny rozmiar okna: `1280 x 820` oraz `minWidth: 360`, `minHeight: 640` (aby można było testować również wąski widok mobilny),
     - Unikalny identyfikator bundla (np. `"com.financesapp.desktop"` – determinuje stałą ścieżkę bazy IndexedDB w `~/Library/WebKit/com.financesapp.desktop/`).
   - Wygenerowanie zestawu ikon aplikacji macOS (`.icns`) i PWA (`npx tauri icon ...`).
   - Dodanie skryptów pomocniczych w `package.json`:
     - `"tauri:dev": "tauri dev"`
     - `"tauri:build": "tauri build"`
   - Uzupełnienie `.gitignore` o katalog artefaktów kompilacji Rusta: `/src-tauri/target`.

2. **Dopracowanie PWA i Offline (`public/` oraz `ngsw-config.json`):**
   - Weryfikacja `public/manifest.webmanifest` (`display: "standalone"`, kolory motywu, ikony `192x192` i `512x512`, język `"pl"`).
   - Upewnienie się w `ngsw-config.json` i `src/index.html`, że aplikacja nie wymaga połączenia z internetem do załadowania czcionek/ikon (lokalne paczki fontów lub prawidłowa strategia cache w Service Workerze, aby po odcięciu Wi-Fi aplikacja startowała bez brakujących ikon!).

3. **Gotowość stylów pod przyszły telefon (iOS / Android Capacitor):**
   - Sprawdzenie paddingów `env(safe-area-inset-top)` i `env(safe-area-inset-bottom)` w `AppShellComponent`, aby dolny pasek nawigacji nie nachodził na belkę systemową iOS po instalacji jako PWA na iPhonie lub późniejszym zbudowaniu w Capacitorze.

---

## 4. Kryteria Akceptacji

- [ ] Komenda `npm run tauri:dev` uruchamia serwer deweloperski Angulara i otwiera natywne okno aplikacji na macOS z działającym Hot Reloadem.
- [ ] Komenda `npm run tauri:build` buduje działającą aplikację `Finances App.app` (oraz obraz `.dmg`) w `src-tauri/target/release/bundle/`.
- [ ] Dane wpisane w natywnej aplikacji macOS pozostają zapisane po całkowitym zamknięciu (`Cmd+Q`) i ponownym uruchomieniu aplikacji.
- [ ] Aplikacja działa w 100% offline (przy wyłączonym Wi-Fi wszystkie ikony, style, widoki i baza IndexedDB ładują się poprawnie).
- [ ] Obecność katalogu `src-tauri/` nie powoduje żadnych błędów w `npm run lint` ani `npm run build`.

## 5. Pętla Weryfikacji

```bash
npm run lint
npx prettier --write .
npm run build
npm run tauri:build
```
