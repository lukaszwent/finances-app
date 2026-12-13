# Project: Local-First Finance App (Angular v22+ -> PWA / Mobile)

## 1. Tech Stack & Angular v22+ Rules

- **Architecture:** Strictly Standalone Components (`NgModules` forbidden). Do NOT set `standalone: true` or `changeDetection: ChangeDetectionStrategy.OnPush` (`OnPush` is default in v22+).
- **Reactivity:** Exclusively Signals (`signal`, `computed`, `linkedSignal`, `effect`, `input()`, `output()`, `model()`). No `@Input()`, `@Output()`, or `.mutate()`.
- **Templates:** Built-in control flow (`@if`, `@for` with `track`, `@switch`). No `*ngIf`, `*ngFor`, `*ngSwitch`, `ngClass`, `ngStyle`, or `CommonModule`.
- **Components & DI:** Use `host: {}` instead of `@HostBinding`/`@HostListener`. Use `inject()` instead of constructors. Prefer `@Service` over `@Injectable({ providedIn: 'root' })` for new singletons. Lazy-load feature routes.
- **Forms:** Prefer Signal Forms (`@angular/forms/signals`), fallback to Reactive Forms.
- **UI & Design (MVP):** Angular Material (direct imports like `@angular/material/button`) + mobile-first SCSS (390px baseline, touch targets min 44x44px, WCAG AA contrast, safe-area padding for future Capacitor/PWA).
- **Persistence:** Dexie.js (IndexedDB), `ssr: false`.

## 2. TypeScript Rules

- Strict mode, no `any` (use `unknown`), prefer inference, use `satisfies` over `as`.
- Model async/UI state with discriminated unions (`idle | loading | success | error`), never multiple booleans.

## 3. Sheriff Domain Architecture (`src/app/domains/<domain>/`)

- Layers: `feature-<name>` (smart containers), `ui-<name>` (dumb, `input()`/`output()`/`model()` only, NO DI/services), `data` (models, abstract repos, Dexie repos, Signal state), `util-<name>` (pure functions, no Angular DI).
- **Barrel-Less (`enableBarrelLess: true`):** NO `index.ts` files. Same-domain imports use relative paths; shared imports use `@finances-app/shared/...`. Private files go in `internal/`.
- **Boundaries:** `domain:A` cannot import `domain:B`. `feature` -> `ui, data, util`; `ui` -> `ui, util, data (types only)`; `data` -> `data, util`; `util` -> `util`.

## 4. Local-First Data Pattern

- Never call `Dexie` or `localStorage` from `feature-*` or `ui-*`.
- Abstract every repository (`abstract class XRepository`) in `data/`, bound via DI to `DexieXRepository`.
- Every entity requires: `id: string` (`crypto.randomUUID()`), `createdAt: number`, `updatedAt: number`, `deletedAt: number | null` (soft delete).

## 5. Verification Loop (Run Before Finishing Any Task)

1. `npm run lint`
2. `npx prettier --write .`
3. `npm run build`
4. `npm test -- --run`
