# 03. macOS Environment: Desktop (Tauri v2), PWA & Future Mobile (Capacitor)

This guide is a practical walkthrough for an Angular developer on **macOS** packaging a web app into a native desktop app and preparing for future mobile deployment.

---

## 1. One Angular Codebase -> Desktop & Mobile

We **do not write separate Swift, Rust, or Kotlin UI code**. The entire app is **Angular 22** (`ssr: false`), which compiles via `npm run build` into static files in:

```text
dist/finances-app/browser/
```

The same bundle runs in three ways:

```mermaid
flowchart LR
    ANG["Angular 22 + Dexie.js\n(src/)"] -->|"npm run build"| DIST["Static Build\n(dist/finances-app/browser)"]
    DIST --> PWA["1. Web / PWA\n(Chrome / Safari 'Add to Dock')"]
    DIST --> TAURI["2. macOS Desktop (Tauri v2)\nNative .app / .dmg (~10 MB)"]
    DIST --> CAP["3. Mobile iOS & Android (Capacitor)\nXcode / Android Studio Project"]
```

### Why Tauri v2 Instead of Electron on macOS?

| Feature                  | Tauri v2 (Recommended)                                                                    | Electron                                             |
| :----------------------- | :---------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **`.dmg` / `.app` size** | **~8–12 MB**                                                                              | ~200–300 MB                                          |
| **RAM usage**            | Very low (uses macOS built-in WebKit)                                                     | High (bundles its own Chromium instance)             |
| **Angular integration**  | Points directly to `http://localhost:4200` in dev and `dist/finances-app/browser` in prod | Requires Node.js main process & preload script setup |
| **Need to write Rust?**  | **No.** All logic and Dexie.js run in Angular; Rust is only the native window shell.      | No                                                   |

---

## 2. macOS Setup for Desktop App (Tauri v2)

### Step 1: Apple Xcode Command Line Tools

Check in Terminal:

```bash
xcode-select -p
```

If not installed:

```bash
xcode-select --install
```

### Step 2: Rust Toolchain (`rustup`) – Required by Tauri CLI

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source "$HOME/.cargo/env"
rustc --version
```

### Step 3: Add Tauri CLI to the Angular Project (Task 11)

```bash
npm install -D @tauri-apps/cli@^2.0.0
npx tauri init
```

Configure `npx tauri init` with:

- **Web assets path:** `../dist/finances-app/browser`
- **Dev server URL:** `http://localhost:4200`
- **Before dev command:** `npm run start`
- **Before build command:** `npm run build`

From then on:

- `npm run tauri:dev` – starts `ng serve` and opens the native macOS window with hot reload.
- `npm run tauri:build` – builds Angular for production and outputs `Finances App.app` + `.dmg` in `src-tauri/target/release/bundle/macos/`.

---

## 3. Zero-Install Alternative: PWA

The project already includes `@angular/service-worker` (`ngsw-config.json`). After serving the production build over HTTPS (or `localhost`):

- **macOS:** click the install icon in Chrome/Brave or _File -> Add to Dock_ in Safari for a standalone offline window.
- **iOS / Android:** open in Safari (iOS) or Chrome (Android) and tap **"Add to Home Screen"**.

---

## 4. Future Mobile Packaging (Capacitor)

Because the project enforces from day one:

1. **Mobile-first views** (responsive sidebar on macOS, bottom nav on mobile, `env(safe-area-inset-bottom)` support).
2. **No SSR (`ssr: false`)** and no browser-only APIs unavailable in WebView.
3. **Abstract data repositories (`abstract class ...Repository`).**

Packaging for mobile takes 4 commands:

```bash
npm install @capacitor/core
npm install -D @capacitor/cli
npx cap init "Finances App" "com.financesapp.local" --web-dir dist/finances-app/browser
```

Then:

- **iOS (on macOS):** install **Xcode** + `brew install cocoapods`, then `npm install @capacitor/ios && npx cap add ios && npm run build && npx cap sync ios && npx cap open ios`.
- **Android:** install **Android Studio**, then `npm install @capacitor/android && npx cap add android && npm run build && npx cap sync android && npx cap open android`.

---

## 5. Local Data Storage & Safety in MVP

- **Where IndexedDB (Dexie.js) data lives:**
  - **Tauri on macOS:** dedicated user directory `~/Library/WebKit/<bundle-identifier>/WebsiteData/IndexedDB/` — persistent and unaffected by clearing Safari/Chrome browser history.
  - **Browser / PWA:** browser origin storage, protected via `navigator.storage.persist()` on startup.
- **Cross-device transfer before Backend Sync:**
  - Task 10 adds **`.json` Export / Import**, allowing instant backup and transfer (e.g. via iCloud Drive or AirDrop).
