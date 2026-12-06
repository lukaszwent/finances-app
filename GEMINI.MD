# Projekt: Aplikacja Angular (Local-First -> Desktop/Mobile)

## 1. Stack Technologiczny i Paradygmat

- **Framework:** Angular (najnowsza wersja, wyłącznie **Standalone Components**, `ngModules` są zakazane).
- **Reaktywność i Stan:** Wyłącznie **Angular Signals** (`signal`, `computed`, `effect`, `input()`, `output()`, `model()`). Nie używaj dekoratorów `@Input()` ani `@Output()`.
- **Szablony:** Wyłącznie nowa składnia control flow (`@if`, `@for` z obowiązkowym `track`, `@switch`). Nie używaj `*ngIf`, `*ngFor`, `*ngSwitch`.
- **UI & Styling:** Angular Material (bezpośrednie ścieżki importów, np. `@angular/material/button`) + SCSS. Projektuj widoki _mobile-first_ (responsywne pod PWA, przyszły Capacitor oraz Tauri).
- **Baza danych (Local-First):** Dexie.js (IndexedDB). Brak SSR (`ssr: false`).

## 2. Architektura i Struktura Folderów (Angular Architects / Sheriff)

Projekt jest podzielony na izolowane **domeny** (`src/app/domains/<domena>`) oraz warstwy: `feature`, `ui`, `data`, `util`.

### Struktura każdej domeny:

- `domains/<domena>/feature/` – Smart components (kontenery). Łączą warstwę `data` z `ui`, obsługują routing i akcje użytkownika.
- `domains/<domena>/ui/` – Dumb components (prezentacyjne). Komunikują się **wyłącznie** przez `input()` i `output()`. **Zakaz wstrzykiwania serwisów i repozytoriów.**
- `domains/<domena>/data/` – Modele domenowe, repozytoria Dexie.js / HTTP, serwisy stanu oparte o Signals.
- `domains/<domena>/util/` – Czyste funkcje pomocnicze, walidatory, mappery (bez zależności od Angular DI i UI).

### Ścisłe reguły zależności i hermetyzacji (ESLint Sheriff `enableBarrelLess: true`):

1. **Brak plików `index.ts` (Barrel-Less):** Nie twórz plików `index.ts` w modułach domenowych. Importuj bezpośrednio konkretne pliki z innych dozwolonych modułów (np. `../data/task.repository`).
2. **Hermetyzacja przez `internal/`:** Wszystkie pliki w module są domyślnie publiczne dla uprawnionych warstw. Jeśli plik pomocniczy ma być prywatny wyłącznie dla danego modułu (np. `feature-list`), umieść go w podfolderze `internal/` (np. `feature-list/internal/...`).
3. **Izolacja domen (`domain:*`):** Kod w `domains/A` **nie może** importować niczego z `domains/B`. Wspólny kod umieszczaj w `src/app/shared/`.
4. **Hierarchia warstw (`type:*`):**
   - `type:feature` -> może importować z `type:ui`, `type:data`, `type:util` oraz `domain:shared`.
   - `type:ui` -> może importować tylko z `type:util` (oraz `type:data` wyłącznie dla typów/interfejsów modeli, jeśli zezwala na to `sheriff.config.ts`).
   - `type:data` -> może importować tylko z `type:util` oraz `domain:shared`.
   - `type:util` -> brak zależności od innych warstw (`[]`).

## 3. Wzorzec Danych (Gotowość pod przyszły Backend)

- Komponenty i serwisy UI nie mogą bezpośrednio wywoływać `Dexie` ani `localStorage`.
- Dostęp do danych musi być ukryty za abstrakcyjnym repozytorium (np. `abstract class TaskRepository`) w warstwie `data`, z implementacją `DexieTaskRepository` podpiętą w DI.
- Wszystkie encje muszą używać UUID (`crypto.randomUUID()`) jako `id` oraz zawierać pole `updatedAt: number` pod przyszłą synchronizację z backendem.

## 4. Pętla Weryfikacji (Obowiązkowa po każdym zadaniu)

Zadanie uznaje się za ukończone dopiero wtedy, gdy wszystkie poniższe komendy przejdą bez błędów:

1. `npm run lint` (weryfikuje reguły Angular ESLint oraz granice architektoniczne `@softarc/eslint-plugin-sheriff`).
2. `npx prettier --write .` (formatuje zmodyfikowane pliki).
3. `npm run build` (potwierdza poprawność kompilacji TypeScript i szablonów).
