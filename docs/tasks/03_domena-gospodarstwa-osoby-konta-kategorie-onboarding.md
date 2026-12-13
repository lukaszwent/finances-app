# Zadanie 03: Gospodarstwo Domowe – 2 Osoby, Konta ("Gdzie Wpłacać"), Kategorie i Onboarding

## 1. Cel Zadania

Umożliwienie skonfigurowania fundamentu danych gospodarstwa domowego: dwóch partnerów, ich kont osobistych, Konta Wspólnego oraz zewnętrznych odbiorców płatności (dzięki czemu przy każdej opłacie dokładnie wiadomo, **gdzie i na jakie konto wpłacać**), słownika kategorii wydatków oraz szybkiego kreatora pierwszego uruchomienia (Onboarding).

Ponieważ lista członków gospodarstwa, kont płatniczych i kategorii jest wykorzystywana przekrojowo przez domeny `budget`, `tricount` oraz `analytics`, ich abstrakcyjne repozytoria i modele umieszczamy w `domains/shared/data`, natomiast widoki zarządzania i kreator w izolowanej domenie `domains/household`.

---

## 2. Zakres Prac i Struktura Plików

1. **Modele i abstrakcyjne repozytoria słownikowe (`domains/shared/data`):**
   - `src/app/domains/shared/data/member.model.ts`
   - `src/app/domains/shared/data/payment-destination.model.ts`
   - `src/app/domains/shared/data/category.model.ts`
   - `src/app/domains/shared/data/household-directory.repository.ts` (`abstract class HouseholdDirectoryRepository`)
   - `src/app/domains/shared/data/dexie-household-directory.repository.ts` (implementacja na `FinancesDatabase` + domyślny seed kategorii przy pierwszym starcie)
   - `src/app/domains/shared/data/household-directory.store.ts` (Signal Store udostępniający reaktywnie `members()`, `personalAccounts()`, `jointAccounts()`, `externalPayees()`, `categories()`, `isConfigured()`).

2. **Domena konfiguracji gospodarstwa (`domains/household`):**
   - `src/app/domains/household/ui-member-form/member-form.component.ts` – edycja imion i kolorów Osoby 1 i Osoby 2.
   - `src/app/domains/household/ui-destination-list/destination-list.component.ts` – lista i dialog dodawania/edycji miejsc wpłat (`Konto Osobiste`, `Konto Wspólne`, `Odbiorca Zewnętrzny` z podpowiedzią np. nr konta / "Autopobranie" / "eBOK").
   - `src/app/domains/household/ui-category-manager/category-manager.component.ts` – lista kategorii z ikonami Material i możliwością dodania własnej kategorii.
   - `src/app/domains/household/feature-setup/household-setup.page.ts` – główna strona `/household` łącząca `HouseholdDirectoryStore` z komponentami `ui-*`.
   - `src/app/domains/household/feature-onboarding/onboarding-wizard.page.ts` – prosty 3-krokowy `mat-stepper` uruchamiany, gdy `isConfigured() === false` (1. Imiona 2 osób -> 2. Konto wspólne i konta osobiste -> 3. Zapis i przejście do budżetu).

---

## 3. Szczegóły Implementacyjne

- **Domyślne kategorie systemowe (seed):**
  - `Kredyt hipoteczny` (`home`), `Ubezpieczenie` (`shield`), `Wspólnota / Czynsz` (`apartment`), `Prąd i Media` (`bolt`), `Jedzenie i Dom` (`shopping_cart`), `Transport` (`directions_car`), `Zdrowie` (`medical_services`), `Rozrywka` (`movie`), `Inne` (`category`).
- **Walidacja:**
  - Gospodarstwo w MVP posiada dokładnie 2 aktywnych partnerów (`roleOrder: 1` oraz `roleOrder: 2`), z możliwością zmiany ich nazw i kolorów w dowolnym momencie.
  - Każda zmiana rekordu aktualizuje `updatedAt: Date.now()`, a usuwanie własnych kategorii lub kont wykonuje soft-delete (`deletedAt: Date.now()`), żeby nie uszkodzić historycznych powiązań w wydatkach.
- **Guard routingu (`householdConfiguredGuard`):**
  - Jeśli w bazie nie ma jeszcze skonfigurowanych 2 osób, przekierowuje użytkownika na `/onboarding`, skąd w mniej niż minutę tworzy profil startowy.

---

## 4. Kryteria Akceptacji

- [ ] Przy pierwszym uruchomieniu pustej aplikacji użytkownik trafia do kreatora Onboarding i może utworzyć 2 osoby oraz podstawowe konta (np. Konto Osobiste A, Konto Osobiste B, Konto Wspólne).
- [ ] Na ekranie `/household` można dodawać i edytować odbiorców płatności (np. `"Wspólnota Osiedle"`, `"Tauron eBOK – Prąd"`) wraz z notatką/numerem konta.
- [ ] Dane zapisują się w IndexedDB i są widoczne po odświeżeniu przeglądarki (`F5`).
- [ ] Dostęp do bazy odbywa się wyłącznie przez `HouseholdDirectoryRepository`.

## 5. Pętla Weryfikacji

```bash
npm run lint
npx prettier --write .
npm run build
```
