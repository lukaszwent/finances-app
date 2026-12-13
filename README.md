# Finances App

A local-first personal and household finance application built with **Angular 22+**, **Angular Material**, and **Dexie.js (IndexedDB)**, designed for two-person budget planning, optimal bill splitting, shared expenses (Tricount-style), and offline-first usage (PWA / Desktop).

---

## Key Capabilities (Planned & In Progress)

- **Local-First Persistence:** All data is stored locally in IndexedDB (`finances-app-db`) with `StoragePersistenceService` (`navigator.storage.persist()`) and sync-ready metadata (`UUID`, `createdAt`, `updatedAt`, `deletedAt`).
- **Integer-Cent Arithmetic:** Monetary values are stored and calculated exclusively in integer cents (`MoneyCents`) with Largest Remainder allocation (`allocateByWeights`) to avoid IEEE-754 rounding drift.
- **Household & Income Ratios:** Two-member budget setup with configurable payment destinations, categories, and automatic or custom income-based split ratios.
- **Bills & Optimal Split Engine:** Fixed, variable, and joint-pool obligations assigned to minimize direct partner-to-partner transfers.
- **Shared Expenses & Settlements:** Ad-hoc expense tracking (`EQUAL`, `PROPORTIONAL`, `EXACT`, `PERCENTAGE`, `FULL_FOR_MEMBER`) and net balance settlement.
- **Backup & Portability:** Full JSON export/import with future-ready desktop (Tauri) and mobile (Capacitor) targets.

---

## Tech Stack

| Layer            | Technology                                                                     |
| :--------------- | :----------------------------------------------------------------------------- |
| **Framework**    | Angular `^22.2.0` (Standalone Components, Signals, `OnPush` default)           |
| **UI & Styling** | Angular Material `^22.3.2` (M3 theme), Mobile-first SCSS (`safe-area-inset-*`) |
| **Database**     | Dexie.js `^4.4.7` (IndexedDB) + PWA Service Worker (`@angular/service-worker`) |
| **Architecture** | `@softarc/eslint-plugin-sheriff` (Barrel-less Domain Architecture)             |
| **Testing**      | Vitest `^5.0.0` + `jsdom`                                                      |
| **Code Quality** | ESLint `^10.14.0`, Prettier `^3.8.1`, Husky, Commitlint (`conventional`)       |

---

## Architecture

The codebase follows a **Barrel-Less** (`enableBarrelLess: true`) domain-driven structure enforced by [sheriff.config.ts](sheriff.config.ts):

```text
src/app/domains/<domain>/
├── feature-<name>/   # Smart containers (can import ui, data, util)
├── ui-<name>/        # Presentational components (input()/output()/model() only, no DI)
├── data/             # Models (*.model.ts), abstract & Dexie repositories, Signal state
└── util-<name>/      # Pure functions & types (no Angular DI)
```

- Cross-domain imports between business domains are blocked (`domain:*` may only import itself and `domain:shared`).
- Every tested unit (helper function, service, repository, database) is grouped with its `.spec.ts` file inside a dedicated kebab-case folder.

---

## Getting Started

### Prerequisites

- **Node.js** (LTS recommended)
- **npm** (`packageManager: npm@11.19.0`)

### Installation

```bash
npm install
```

### Development Server

```bash
npm start
```

Open `http://localhost:4200/` in your browser.

---

## Available Scripts

| Command                     | Description                                          |
| :-------------------------- | :--------------------------------------------------- |
| `npm start`                 | Start local Angular dev server (`ng serve`)          |
| `npm run build`             | Build production bundle (`ng build`)                 |
| `npm run watch`             | Build in development watch mode                      |
| `npm test -- --watch=false` | Run Vitest unit tests once                           |
| `npm run lint`              | Run ESLint and Sheriff architectural boundary checks |
| `npm run prettier`          | Check/format staged files with `pretty-quick`        |
| `npx prettier --write .`    | Format all project files with Prettier               |

---

## Documentation

- [Architecture & Stack](docs/01-architecture-and-stack.md)
- [Data Model & Financial Algorithms](docs/02-data-model-and-algorithms.md)
- [macOS Desktop, PWA & Mobile](docs/03-macos-desktop-pwa-mobile.md)
- [Implementation Task Index](docs/tasks/00_mvp-task-index.md)
- [Project Engineering Rules](GEMINI.MD)
