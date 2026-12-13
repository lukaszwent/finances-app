# Task 03: Household Domain – 2 Members, Accounts ("Where to Pay"), Categories & Onboarding

## 1. Objective

Enable configuration of the core household data: two partners, their personal accounts, the Joint Account, and external payment destinations (so every obligation clearly specifies **where and to which account to pay**), expense categories, and a fast first-run onboarding wizard.

Because members, payment destinations, and categories are shared across `budget`, `tricount`, and `analytics`, their models and abstract repositories live in `domains/shared/data`, while management views and onboarding live in the isolated `domains/household` domain.

---

## 2. Scope & File Structure

1. **Shared Dictionary Models & Repositories (`domains/shared/data`):**
   - `src/app/domains/shared/data/member.model.ts`
   - `src/app/domains/shared/data/payment-destination.model.ts`
   - `src/app/domains/shared/data/category.model.ts`
   - `src/app/domains/shared/data/household-directory.repository.ts` (`abstract class HouseholdDirectoryRepository`)
   - `src/app/domains/shared/data/dexie-household-directory/dexie-household-directory.repository.ts` (Dexie implementation on `FinancesDatabase` + default category seeding on first launch)
   - `src/app/domains/shared/data/household-directory/household-directory.store.ts` (Signal store exposing `members()`, `personalAccounts()`, `jointAccounts()`, `externalPayees()`, `categories()`, `isConfigured()`).

2. **Household Setup Domain (`domains/household`):**
   - `src/app/domains/household/ui-member-form/member-form.component.ts` – edit names and colors for Person 1 and Person 2.
   - `src/app/domains/household/ui-destination-list/destination-list.component.ts` – list & dialog to add/edit payment destinations (`Personal Account`, `Joint Account`, `External Payee` with account number/hint).
   - `src/app/domains/household/ui-category-manager/category-manager.component.ts` – category list with Material Symbols icons and custom category creation.
   - `src/app/domains/household/feature-setup/household-setup.page.ts` – `/household` page connecting `HouseholdDirectoryStore` with `ui-*` components.
   - `src/app/domains/household/feature-onboarding/onboarding-wizard.page.ts` – 3-step `mat-stepper` triggered when `isConfigured() === false` (1. Partner names -> 2. Joint & personal accounts -> 3. Save & go to budget).

---

## 3. Implementation Details

- **Default system categories (seed):**
  - `Kredyt hipoteczny` (`home`), `Ubezpieczenie` (`shield`), `Wspólnota / Czynsz` (`apartment`), `Prąd i Media` (`bolt`), `Jedzenie i Dom` (`shopping_cart`), `Transport` (`directions_car`), `Zdrowie` (`medical_services`), `Rozrywka` (`movie`), `Inne` (`category`).
- **Validation:**
  - MVP supports exactly 2 active partners (`roleOrder: 1` and `roleOrder: 2`), whose names and colors can be edited anytime.
  - Every mutation updates `updatedAt: Date.now()`, and deleting custom categories/accounts performs a soft delete (`deletedAt: Date.now()`) to preserve historical expense links.
- **Route Guard (`householdConfiguredGuard`):**
  - Redirects to `/onboarding` if 2 active members are not yet configured.

---

## 4. Acceptance Criteria

- [ ] On first launch with an empty database, the user is guided to `/onboarding` to set up 2 members and basic accounts.
- [ ] On `/household`, users can add and edit external payment destinations (e.g. `"HOA"`, `"Energy Provider eBOK"`) with notes/account hints.
- [ ] Data persists in IndexedDB across browser reloads (`F5`).
- [ ] Database access goes exclusively through `HouseholdDirectoryRepository`.

## 5. Verification Loop

```bash
npm run lint
npx prettier --write .
npm run build
```
