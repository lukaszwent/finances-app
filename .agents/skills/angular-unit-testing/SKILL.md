---
name: angular-unit-testing
description: Standards and patterns for writing, reviewing, and refactoring Angular v22+ unit tests in this repository (Vitest, zoneless TestBed, Signals, Sheriff boundaries, Page Objects, and shared test factories). Use whenever creating, updating, or reviewing `*.spec.ts` files, test helpers, fakes, or Page Objects.
---

# Angular Unit Testing Standards

Follow these rules whenever you write, review, or refactor unit tests in this repository. They apply alongside `GEMINI.MD` and complement the `tdd` skill.

## 1. What to test (and what to avoid)

- **Test behavior and public API, not implementation details.** Verify observable outcomes through public interfaces (inputs, outputs, public signals/methods, rendered DOM, repository/store state). Never test `private` methods/fields or couple assertions to internal variable names or call order unless order is part of the contract.
- **Test components from the user's perspective.** Interact via DOM events (clicks, input changes, tab switches, dialog submissions) and assert rendered output, ARIA state, disabled state, and emitted events.
- **Cover edge cases and error paths.** Include loading, empty, error/retry, boundary values (e.g. `-0`, single remaining joint account, system vs custom category), and validation states (blank/whitespace input, rejected saves).
- **Do not chase 100% coverage.** Prioritize critical user flows, business invariants, and pure logic over trivial getters, styling rules, or framework wiring.

## 2. Isolation, mocks, and test data

- **Isolate the unit under test.** Replace external boundaries (repositories, routers, date providers, storage managers, breakpoints) with fakes, stubs, or spies rather than real IndexedDB or browser globals.
- **Use type-safe mocks matching the real contract.** Extend abstract repository classes (e.g. `FakeHouseholdDirectoryRepository`) or satisfy the full typed interface instead of loose partial casts or `as unknown as ...` shortcuts.
- **Use shared test data factories.** Build domain entities via `household-test-factories.ts` (e.g. `createMember`, `createCategory`, `createPaymentDestination`, `createOnboardingPayload`) with focused overrides instead of duplicating large inline object literals.
- **Use Page Objects or selector helpers for complex components.** Encapsulate DOM queries and multi-step interactions (opening tabs, filling Material dialogs, stepping through wizards) inside co-located `*.po.ts` classes or local Page Object classes so tests read like user scenarios.

## 3. Structure and readability

- **Follow AAA (Arrange, Act, Assert).** Keep each test structured cleanly into setup, action, and assertion steps.
- **One test = one reason to fail.** Avoid mega-tests that chain add + edit + delete or call `TestBed.resetTestingModule()` multiple times inside one `it()`. Split unrelated states and scenarios into separate `it()` or `it.each()` cases.
- **Write requirement-driven test names.** Describe condition and expected outcome (e.g. `"keeps the destination dialog open when saving fails"`, `"disables delete on the sole joint account"`), not just method names.
- **Zero shared mutable state.** Never leak spies, mocks, open Material overlays, or mutated fixture objects between tests. Always clean up in `afterEach` (e.g. `vi.restoreAllMocks()`, `dialog?.closeAll()`, clearing `OverlayContainer`).

## 4. Async, zoneless, and modern ecosystem

- **Angular v22 zoneless + `@angular/build:unit-test` + Vitest.** Do NOT use `fakeAsync`, `tick`, or `waitForAsync`. Use native `async/await` with Vitest (`describe`, `it`, `expect`, `vi`).
- **Stabilize the view consciously.** Pass signal inputs via `fixture.componentRef.setInput(...)`, call `fixture.detectChanges()` and `await fixture.whenStable()` (or `flushComponentUi(fixture)` when waiting for Material dialogs/overlays/macrotasks).
- **Avoid fragile `done` callbacks.** Always return/await promises or use deterministic fakes and spies.

## 5. Repository hygiene and design smell

- **Treat hard-to-test units as a design signal.** If a component requires dozens of mocks or elaborate setup, it likely mixes UI and domain logic or owns too many responsibilities. Split into smaller `ui-*` components, pure `util-*` helpers, or focused services rather than piling on mocks.
- **Keep tests in sync with refactors.** Update or delete obsolete assertions in the same change. Never leave dead, skipped, or commented-out tests behind.

## Repository-Specific Conventions

### Tooling & Packages

- Use `TestBed` + Vitest (`describe`, `it`, `expect`, `vi`). Do **not** add new testing libraries.

### Sheriff Placement & File Organization

- **Folder-per-tested-unit rule:** wrap every tested unit (helper, factory, service, store, component) together with its `.spec.ts` file inside a dedicated kebab-case folder named after the file without dot suffixes.
- **Pure DOM helpers:** `src/app/domains/shared/util-testing/<name>/<name>.ts` + `<name>.spec.ts` (keep pure TypeScript with no Angular DI or `data`/`ui` imports).
  - Reuse `setInputValue`, `flushComponentUi`, `queryRequired`, and `normalizeWhitespace` from `dom-test-helpers/dom-test-helpers.ts`.
- **Entity factories & repository fakes:** `src/app/domains/shared/data/<name>/...`
  - Reuse `createMember`, `createCategory`, `createPaymentDestination`, and `createOnboardingPayload` from `household-test-factories/household-test-factories.ts`.
  - Reuse `FakeHouseholdDirectoryRepository` from `household-directory/household-directory-repository.fake.ts`.
- **Page Objects:** co-locate `<component-name>.po.ts` inside the component's kebab-case folder (or define a small local class inside the spec when only one test file needs it).
- **Barrel-less:** never create `index.ts` files. Use relative imports inside the same domain and `@finances-app/shared/...` across domains.

### Critical `tsconfig.app.json` Pitfall

`tsconfig.app.json` compiles `src/**/*.ts` with `"types": []` and excludes only `src/**/*.spec.ts`. Therefore:

- Non-`.spec.ts` files (`*.po.ts`, `*.fake.ts`, `dom-test-helpers.ts`, `household-test-factories.ts`) **MUST NEVER import from `vitest`** or reference Vitest globals (`expect`, `vi`, `describe`, `it`).
- Throw a descriptive `Error` inside helpers/Page Objects when a required element is missing (see `queryRequired`), and keep assertions inside `*.spec.ts`.

### Resilient Semantic Selectors

Prefer selectors tied to accessibility, semantics, or explicit test contracts over CSS layout/BEM classes so styling refactors never break tests:

1. `data-testid` (e.g. `button[data-testid="dest-submit"]`)
2. ARIA roles and labels (e.g. `nav[aria-label="Dolna nawigacja"]`, `[role="tab"]`, `[role="alert"]`, `button[aria-label="Poprzedni miesiąc"]`)
3. Visible user text (Polish UI labels such as `"Konta i odbiorcy"`, `"Zapis trwały aktywny"`, `"Brak kategorii."`)
4. Avoid BEM/layout selectors such as `nav.bottom-nav` or `.app-shell__storage-footer`.

### ESLint Rules in Test Files

All `src/**/*.ts` rules apply to specs, helpers, factories, and Page Objects:

- Module-level `const` values must use `UPPER_CASE`.
- Every class member (including test host components and Page Objects) requires an explicit accessibility modifier (`private`, `protected`, `public`; constructors exempt) and must follow `member-ordering` (`private` -> `public` -> `protected` instance fields, constructor, getters/setters, `public` -> `protected` -> `private` methods).
- Add blank lines before `return`, before/after `if`, and after grouped `const`/`let` declarations before other statements.
- 4-space indentation for TypeScript, single quotes, trailing commas, `printWidth: 100`.

### Quick Patterns

```ts
// Component test with AAA, semantic selector, and spy cleanup
describe('ExamplePageComponent', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows an error alert when loading fails', async () => {
    // Arrange
    const { fixture } = await setup({ failLoad: true });
    const alert = queryRequired<HTMLElement>(fixture.nativeElement, '[role="alert"]');

    // Act
    // (initial load already triggered by component creation)

    // Assert
    expect(alert.textContent).toContain('Brak dostępu');
  });
});
```

```ts
// Parameterized matrix instead of TestBed.resetTestingModule() inside one it()
it.each([
  { state: { status: 'idle' } satisfies StoragePersistenceState, expected: 'Sprawdzanie zapisu…' },
  {
    state: {
      status: 'success',
      persisted: true,
      supported: true,
    } satisfies StoragePersistenceState,
    expected: 'Zapis trwały aktywny',
  },
])('renders passive status "$expected"', async ({ state, expected }) => {
  const fixture = await setup(state);
  const el = fixture.nativeElement as HTMLElement;

  expect(el.textContent).toContain(expected);
  expect(el.querySelector('button')).toBeNull();
});
```
