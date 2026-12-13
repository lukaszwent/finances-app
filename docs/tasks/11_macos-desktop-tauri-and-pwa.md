# Task 11: macOS Desktop App (Tauri v2), Offline PWA Polish & Mobile Readiness

## 1. Objective

Package the Angular app as a **native macOS desktop application** using **Tauri v2** (building `Finances App.app` and `.dmg`), finalize **offline PWA** support, and verify compatibility for future **Capacitor** mobile packaging.

See [`docs/03-macos-desktop-pwa-mobile.md`](../03-macos-desktop-pwa-mobile.md) for macOS tooling background.

---

## 2. macOS Prerequisites (One-Time System Setup)

Ensure the following are installed on macOS:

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

## 3. Scope & File Structure

1. **Tauri v2 Configuration (`src-tauri/`):**
   - Install CLI: `npm install -D @tauri-apps/cli@^2.0.0`
   - Initialize Tauri (`npx tauri init`) for Angular 22 (`@angular/build:application`):
     - `frontendDist`: `"../dist/finances-app/browser"`
     - `devUrl`: `"http://localhost:4200"`
     - `beforeDevCommand`: `"npm run start"`
     - `beforeBuildCommand`: `"npm run build"`
   - Configure macOS window in `src-tauri/tauri.conf.json`:
     - Window title: `"Finances App"`
     - Default size: `1280 x 820`, `minWidth: 360`, `minHeight: 640` (to allow testing narrow mobile layouts)
     - Unique bundle identifier (e.g. `"com.financesapp.desktop"`, determining the IndexedDB storage path under `~/Library/WebKit/com.financesapp.desktop/`).
   - Generate macOS (`.icns`) and PWA icons (`npx tauri icon ...`).
   - Add npm scripts in `package.json`: `"tauri:dev": "tauri dev"`, `"tauri:build": "tauri build"`.
   - Add `/src-tauri/target` to `.gitignore`.

2. **PWA & Offline Polish (`public/` & `ngsw-config.json`):**
   - Verify `public/manifest.webmanifest` (`display: "standalone"`, theme colors, `192x192` & `512x512` icons, `lang: "pl"`).
   - Ensure fonts/icons work offline (self-hosted font assets or proper Service Worker caching so icons never break offline).

3. **Mobile Safe-Area Readiness (iOS / Android Capacitor):**
   - Verify `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` in `AppShellComponent` so bottom navigation never overlaps the iOS home indicator.

---

## 4. Acceptance Criteria

- [ ] `npm run tauri:dev` starts the Angular dev server and opens a native macOS window with hot reload.
- [ ] `npm run tauri:build` outputs `Finances App.app` and `.dmg` in `src-tauri/target/release/bundle/`.
- [ ] Data entered in the native macOS app persists after quitting (`Cmd+Q`) and relaunching.
- [ ] App works 100% offline (with Wi-Fi disabled, all icons, styles, routes, and IndexedDB load properly).
- [ ] `src-tauri/` causes zero errors in `npm run lint` or `npm run build`.

## 5. Verification Loop

```bash
npm run lint
npx prettier --write .
npm run build
npm run tauri:build
```
