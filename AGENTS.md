# Project: Local-First Finance App (Angular v22+ -> PWA / Mobile)

## 1. Tech Stack & Angular v22+ Rules

- **Architecture:** Strictly Standalone Components (`NgModules` forbidden). Do NOT set `standalone: true` or `changeDetection: ChangeDetectionStrategy.OnPush` (`OnPush` is default in v22+).
- **Reactivity:** Exclusively Signals (`signal`, `computed`, `linkedSignal`, `effect`, `input()`, `output()`, `model()`). No `@Input()`, `@Output()`, or `.mutate()`.
- **Templates:** Built-in control flow (`@if`, `@for` with `track`, `@switch`). No `*ngIf`, `*ngFor`, `*ngSwitch`, `ngClass`, `ngStyle`, or `CommonModule`.
- **Components & DI:** Use `host: {}` instead of `@HostBinding`/`@HostListener`. Use `inject()` instead of constructors. Prefer `@Service` over `@Injectable({ providedIn: 'root' })` for new singletons. Lazy-load feature routes.
- **Forms:** Prefer Signal Forms (`@angular/forms/signals`), fallback to Reactive Forms.
- **UI & Design (MVP):** Angular Material (direct imports like `@angular/material/button`) + mobile-first SCSS (390px baseline, touch targets min 44x44px, WCAG AA contrast, safe-area padding for future Capacitor/PWA).
  - **Design Tokens:** Use semantic CSS custom properties (`--app-*`) from `src/styles/_tokens.scss` (4px spacing grid, radii, borders, colors, typography, sizes, z-index, safe areas) instead of hardcoded values or raw `--mat-sys-*` tokens in component styles.
  - **Global Mixins:** Reuse layout, surface, focus-ring, touch-target, badge, truncation, list-reset, and safe-area helpers via `@use 'mixins' as m;` (`src/styles/_mixins.scss`, resolved via `angular.json` `stylePreprocessorOptions.includePaths`).
  - **Nested BEM:** Use one top-level `.block { &__el {} &--mod {} }` per component SCSS file, `:host` for pure wrapperless flex/block containers (or a lightweight root wrapper when the component has BEM elements), and zero bare tag or child-component selectors.
  - **Stylelint Guardrails:** Design tokens, no raw `px`/`rem`/`em`/colors/`--mat-sys-*`, nested BEM, and zero bare tag selectors are enforced automatically via `stylelint.config.mjs` (`npm run lint:styles`, included in `npm run lint` and `.husky/pre-commit`).
- **Persistence:** Dexie.js (IndexedDB), `ssr: false`.

## 2. TypeScript Rules

- Strict mode (`"strict": true` in `tsconfig.json`), no `any` (use `unknown`), use `satisfies` over `as`.
- **Member accessibility (enforced via `@typescript-eslint/explicit-member-accessibility`):** every class member must explicitly declare the minimal accessibility modifier — `private` when used only inside the class body (TS-only), `protected` when the member is also referenced from the component template, `public` when the member is part of the external API (`input()`/`output()`/`model()` or members used by other classes, host components, or tests). Constructors are exempt.
- **Class member ordering (enforced via `@typescript-eslint/member-ordering`):** order class members as: static fields (`public` -> `protected` -> `private`), instance fields (`private` for `inject()` dependencies and backing signals -> `public` for external API such as `input()`/`output()`/`model()` and readonly signals -> `protected` for template-bound state), constructor, getters/setters (`public` -> `protected` -> `private`), and methods (`public` -> `protected` -> `private`). This keeps `public -> protected -> private` for all methods while respecting ES2022 top-down field initialization order (`inject()` / backing signals initialized before fields that read them).
- **Property initializer extraction (`computed`, `toSignal`, `form`, etc.):** keep simple single-expression initializers inline, but extract non-trivial initializer logic (more than ~3–4 lines, conditionals/loops, multi-step RxJS pipes in `toSignal()`, or larger `form()` schemas) into a dedicated `private` helper method on the class (or a pure function extracted to its own helper file/`util-*` folder when it does not use `this`).
- **Type inference:** prefer TypeScript inference for variables, class properties, and parameters when the type is trivially inferable; do not add redundant annotations (enforced via `@typescript-eslint/no-inferrable-types` from the `typescript-eslint` stylistic config). Add explicit annotations where TypeScript cannot infer the intended type or where they materially improve API clarity. Do not use the deprecated `@typescript-eslint/typedef` rule.
- Model async/UI state with discriminated unions (`idle | loading | success | error`), never multiple booleans.
- Extract data models, interfaces, and types into dedicated `*.model.ts` / `*.types.ts` files instead of co-locating them in services or components.
- Use the shared nullability aliases from `shared/util-types/nullability.types.ts`: `Nullable<T>` for `T | null`, `Optional<T>` for `T | undefined`, and `Maybe<T>` for `T | null | undefined`.
- Module-level/global constants must use `UPPER_CASE` (enforced via `@typescript-eslint/naming-convention`).
- **Standalone helper extraction:** do NOT place helper functions in the same file as a component (or service/store). Extract them into a dedicated file together with `.spec.ts` unit tests, wrapped in a kebab-case folder named after the file without dot suffixes (stripping everything from the first `.` onward). Cohesive helpers serving a single purpose within a domain may be grouped in one file inside its matching folder (e.g. `onboarding-wizard-helpers/onboarding-wizard-helpers.ts` + `onboarding-wizard-helpers.spec.ts`).
- Group every tested unit (helper function or cohesive helper group, service, repository, component, database) together with its `.spec.ts` test inside a dedicated kebab-case folder named after the file without dot suffixes (e.g. `util-money/pln-to-cents/pln-to-cents.ts` + `pln-to-cents.spec.ts`, `data/finances-db/finances.db.ts` + `finances.db.spec.ts`, `active-month/active-month.store.ts` + `active-month.store.spec.ts`, `onboarding-wizard-page/onboarding-wizard-page.component.ts` + `onboarding-wizard-page.component.spec.ts`).
- Indentation: 4 spaces for TypeScript/SCSS (2 spaces for HTML/JSON/Markdown) via `.prettierrc` and `.editorconfig`.
- Code spacing (enforced via ESLint `padding-line-between-statements`): blank line before `return`, blank line before/after `if`, group consecutive variable declarations (`const`/`let`/`var`) together, and add a blank line after variable declarations before other statements.
- **Unit testing:** follow `.agents/skills/angular-unit-testing/SKILL.md` whenever writing, reviewing, or refactoring `*.spec.ts` files, helpers, fakes, or Page Objects (`TestBed` + Vitest zoneless, AAA, one reason to fail, zero `TestBed.resetTestingModule()` inside `it()`, semantic selectors over BEM classes, shared `dom-test-helpers` & `household-test-factories`). Non-`.spec.ts` files are compiled by `tsconfig.app.json` (`"types": []`), so helpers/factories/fakes/Page Objects must NEVER import from `vitest` or use Vitest globals.

## 3. Design Principles (SOLID, DRY, YAGNI, KISS)

Treat these as practical design guidelines, not rigid dogma. **SOLID** structures larger architecture, while **YAGNI** and **KISS** act as guardrails against premature abstraction and over-engineering.

- **SRP (Single Responsibility):** Give each class/module one reason to change. Avoid God Components and God Services — separate smart containers (`feature-*`), dumb UI (`ui-*`), domain stores/repositories (`data/`), mappers, and pure logic (`util-*`).
- **OCP (Open/Closed):** Extend behavior via directives, strategy functions, and swappable DI implementations (e.g. guards, repositories, validators) instead of piling new `if`/`switch` branches into existing classes.
- **LSP (Liskov Substitution):** Subtypes and implementations of shared contracts/repositories must honor base expectations without throwing unsupported errors or introducing hidden side effects. Prefer composition over component inheritance.
- **ISP (Interface Segregation):** Split fat contracts into small, role-specific interfaces, repositories, and narrow component `input()`/`output()`/`model()` APIs so consumers never depend on members they do not use or stub.
- **DIP (Dependency Inversion):** High-level modules depend on Angular DI abstractions (`abstract class` repositories, `InjectionToken`s), never directly on concrete details (`Dexie`, browser APIs, storage globals).
- **DRY (Don't Repeat Yourself — Reusable Components & Helpers):** Keep every piece of knowledge in one place. Proactively extract repeated UI blocks into reusable `ui-*` components (domain-local, or under `domains/shared/ui-*` when shared across domains) and shared logic into pipes, directives, or `util-*` helpers instead of duplicating templates or code. Avoid forcing unrelated logic together when two snippets only _look_ similar but have different business reasons to change.
- **YAGNI (You Aren't Gonna Need It):** Do not build speculative features, generic base classes, or extra architectural layers "for the future." Add abstractions and patterns incrementally when real complexity or repetition justifies them.
- **KISS (Keep It Simple, Stupid):** Prefer the simplest readable solution that works — small components, clear data flow, and Signals for straightforward state instead of clever one-liners or deeply nested RxJS streams.

## 4. Sheriff Domain Architecture (`src/app/domains/<domain>/`)

- Layers: `feature-<name>` (smart containers), `ui-<name>` (dumb, `input()`/`output()`/`model()` only, NO DI/services), `data` (models, abstract repos, Dexie repos, Signal state), `util-<name>` (pure functions, no Angular DI).
- **Barrel-Less (`enableBarrelLess: true`):** NO `index.ts` files. Same-domain imports use relative paths; shared imports use `@finances-app/shared/...`. Private files go in `internal/`.
- **Boundaries:** `domain:A` cannot import `domain:B`. `feature` -> `ui, data, util`; `ui` -> `ui, util, data (types only)`; `data` -> `data, util`; `util` -> `util`.

## 5. Local-First Data Pattern

- Never call `Dexie` or `localStorage` from `feature-*` or `ui-*`.
- Abstract every repository (`abstract class XRepository`) in `data/`, bound via DI to `DexieXRepository`.
- Every entity requires: `id: string` (`crypto.randomUUID()`), `createdAt: number`, `updatedAt: number`, `deletedAt: number | null` (soft delete).

## 6. Task Documentation Cleanup

- When completing a task defined in `docs/tasks/*.md`, delete that completed task markdown file as part of the same change. This applies to task files only; keep `docs/tasks/00_mvp-task-index.md` unless explicitly asked otherwise.

## 7. Verification Loop (Run Before Finishing Any Task)

1. `npm run lint`
2. `npx prettier --write .`
3. `npm run build`
4. `npm test -- --watch=false`
