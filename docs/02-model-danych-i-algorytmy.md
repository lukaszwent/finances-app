# 02. Model Danych i Algorytmy Finansowe

## 1. Złota Zasada Arytmetyki Pieniężnej (Grosze / `Cents`)

W JavaScript/TypeScript typ zmiennoprzecinkowy IEEE-754 powoduje błędy zaokrągleń (`0.1 + 0.2 === 0.30000000000000004`). W aplikacji finansowej jest to niedopuszczalne.

- **W bazie danych i w całej logice biznesowej** każdą kwotę przechowujemy jako liczbę całkowitą reprezentującą **grosze** (`type MoneyCents = number`, np. `350000` oznacza `3 500,00 zł`).
- Konwersja na format dziesiętny (`3 500,00 zł`) odbywa się **wyłącznie na granicy UI** (w pipe/komponencie wyświetlającym oraz przy parsowaniu formularza wejściowego).
- Przy dzieleniu kwot przez proporcje (np. `100 groszy / 3` lub `61.37%`) stosujemy **metodę największych reszt (Largest Remainder Method)**, dzięki czemu suma części po zaokrągleniu **zawsze** równa się co do 1 grosza dzielonej kwocie całkowitej.

---

## 2. Schemat Danych (Encje IndexedDB / Dexie.js)

Wszystkie encje dziedziczą po wspólnym kontrakcie gotowym pod przyszłą synchronizację z backendem:

```typescript
export type YearMonth =
  `${number}-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12'}`;
export type MoneyCents = number; // liczba całkowita (grosze)

export interface BaseEntity {
  id: string; // crypto.randomUUID()
  createdAt: number; // Unix timestamp (ms)
  updatedAt: number; // Unix timestamp (ms) - kluczowe dla przyszłego syncu
  deletedAt: number | null; // Soft-delete pod synchronizację
}
```

### Diagram Relacji Encji (ERD)

```mermaid
erDiagram
    MEMBER ||--o{ MONTHLY_INCOME : "osiąga przychód"
    MEMBER ||--o{ PAYMENT_DESTINATION : "posiada konto"
    MEMBER ||--o{ MONTHLY_OBLIGATION : "opłaca rachunek"
    MEMBER ||--o{ SHARED_EXPENSE : "płaci w Tricount"
    PAYMENT_DESTINATION ||--o{ OBLIGATION_TEMPLATE : "miejsce wpłaty"
    PAYMENT_DESTINATION ||--o{ MONTHLY_OBLIGATION : "docelowe konto"
    CATEGORY ||--o{ OBLIGATION_TEMPLATE : "kategoryzuje"
    CATEGORY ||--o{ SHARED_EXPENSE : "kategoryzuje"
    OBLIGATION_TEMPLATE ||--o{ MONTHLY_OBLIGATION : "generuje na miesiąc"
```

### Szczegółowy Opis Tabel w `FinancesDatabase`

#### 2.1. `members` – Uczestnicy Gospodarstwa Domowego (2 osoby)

- `id: string` (UUID)
- `name: string` (np. `"Łukasz"`, `"Ania"`)
- `colorHex: string` (kolor identyfikacyjny na wykresach i osi czasu)
- `roleOrder: 1 | 2` (kolejność wyświetlania: Osoba 1, Osoba 2)
- `defaultPersonalAccountId: string | null`

#### 2.2. `paymentDestinations` – Konta Bankowe i Miejsca Wpłat ("Gdzie wpłacać")

- `id: string` (UUID)
- `name: string` (np. `"Konto Wspólne ING"`, `"mBank Łukasz"`, `"Wspólnota Mieszkaniowa"`, `"PGE / Tauron eBOK"`)
- `kind: 'PERSONAL_ACCOUNT' | 'JOINT_ACCOUNT' | 'EXTERNAL_PAYEE'`
- `ownerMemberId: string | null` (dla `PERSONAL_ACCOUNT` wskazuje właściciela; dla `JOINT_ACCOUNT` i `EXTERNAL_PAYEE` wynosi `null`)
- `accountNumberOrHint: string` (opcjonalny numer rachunku / podpowiedź, np. `"Końcówka ...4820"` lub `"Autopobranie z konta"`)

#### 2.3. `categories` – Kategorie Finansowe

- `id: string` (UUID)
- `name: string` (np. `"Kredyt"`, `"Ubezpieczenie"`, `"Wspólnota / Czynsz"`, `"Prąd i Media"`, `"Jedzenie i Dom"`, `"Transport"`, `"Rozrywka"`, `"Inne"`)
- `icon: string` (nazwa ikony Material Symbols, np. `"home"`, `"bolt"`, `"restaurant"`)
- `isSystem: boolean`

#### 2.4. `monthlyIncomes` – Przychody i Nadpisania Proporcji w Miesiącu

- `id: string` (UUID)
- `yearMonth: YearMonth` (np. `"2026-12"`)
- `memberId: string`
- `title: string` (np. `"Wynagrodzenie zasadnicze"`, `"Premia kwartalna"`)
- `amountCents: MoneyCents`
- `expectedDayOfMonth: number` (`1..31`, np. `10` – dzień spodziewanego wpływu na konto)
- `isRecurringDefault: boolean` (czy kopiować automatycznie przy inicjalizacji kolejnego miesiąca)
- `receivedAt: string | null` (ISO date potwierdzenia wpływu)

Dodatkowo tabela `monthlySettings` (`id` / `yearMonth`):

- `yearMonth: YearMonth`
- `ratioMode: 'BY_INCOME' | 'CUSTOM'` (domyślnie `'BY_INCOME'`, z opcją ręcznego zamrożenia proporcji np. `6000 : 4000` punktów bazowych = `60.00% : 40.00%`).
- `customShareBpsMember1: number | null` (`0..10000`, punkty bazowe, gdzie `10000 = 100.00%`).

#### 2.5. `obligationTemplates` – Szablony Kosztów Stałych, Zmiennych (Prąd) i Pul Wspólnych

Reprezentuje długoterminowe reguły opłat domowych:

- `id: string` (UUID)
- `name: string` (np. `"Kredyt hipoteczny"`, `"Ubezpieczenie na życie"`, `"Wspólnota"`, `"Prąd"`, `"Konto Wspólne – Jedzenie"`)
- `categoryId: string`
- `kind: 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL'`
- `defaultAmountCents: MoneyCents` (kwota stała lub bazowa prognoza dla rachunku zmiennego)
- `billingCycle: 'MONTHLY' | 'BIMONTHLY' | 'QUARTERLY' | 'IRREGULAR'`
- `variableStrategy: 'NONE' | 'ESTIMATE_THEN_ACTUAL' | 'INVOICE_ONLY' | 'MONTHLY_RESERVE'`
  - `'NONE'` – dla zwykłych opłat stałych i pul budżetowych.
  - `'ESTIMATE_THEN_ACTUAL'` – na start miesiąca wstawia prognozę (np. średnią z ostatnich 3 faktur lub `defaultAmountCents`), a po nadejściu rachunku pozwala wpisać faktyczną kwotę.
  - `'INVOICE_ONLY'` – w miesiącach bez faktury wynosi `0 zł`, a płatność pojawia się dopiero po wpisaniu faktury (np. rachunek za prąd co 2 miesiące).
  - `'MONTHLY_RESERVE'` – co miesiąc wlicza stałą rezerwę wpłacaną na Konto Wspólne, z którego potem opłacana jest rzeczywista faktura.
- `dueDayOfMonth: number` (`1..31`, np. `10`, `15`, `24`)
- `paymentDestinationId: string` (gdzie należy wpłacić / skąd schodzi opłata)
- `payerAssignmentMode: 'AUTO' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT'`
- `pinnedMemberId: string | null` (jeśli `'PINNED_MEMBER'`, np. kredyt zawsze przypisany do Osoby A)
- `isActive: boolean`
- `activeFromMonth: YearMonth`

#### 2.6. `monthlyObligations` – Konkretny Plan i Wykonanie Opłat w Danym Miesiącu (`YYYY-MM`)

Każdy miesiąc posiada własne migawki (snapshots) wygenerowane z szablonów. Dzięki temu **zmiana raty kredytu lub czynszu w styczniu 2027 nigdy nie psuje historycznych danych za grudzień 2026**:

- `id: string` (UUID)
- `yearMonth: YearMonth`
- `templateId: string | null` (`null` dla jednorazowego dużego kosztu budżetowego w danym miesiącu)
- `name: string`
- `categoryId: string`
- `kind: 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL'`
- `variableStrategy: 'NONE' | 'ESTIMATE_THEN_ACTUAL' | 'INVOICE_ONLY' | 'MONTHLY_RESERVE'`
- `plannedAmountCents: MoneyCents` (kwota planowana / prognozowana na początku miesiąca)
- `actualAmountCents: MoneyCents | null` (kwota rzeczywista z faktury lub po aktualizacji)
- `amountStatus: 'ESTIMATED' | 'CONFIRMED' | 'SKIPPED_CYCLE'`
- `dueDate: string` (`YYYY-MM-DD`, konkretny termin płatności w tym miesiącu)
- `paymentDestinationId: string`
- `paymentNote: string` (np. `"Nr faktury 12/2026"`)
- `payerMode: 'AUTO' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT'`
- `assignedMemberId: string | null` (wynik działania silnika podziału lub ręcznego przepięcia w danym miesiącu)
- `paymentStatus: 'PENDING' | 'PAID'`
- `paidAt: string | null`
- `deltaAdjustmentExpenseId: string | null` (link do rekordu wyrównującego w Tricount, jeśli faktura za prąd zmieniła kwotę już po wykonaniu przelewów na Konto Wspólne)

#### 2.7. `sharedExpenses` – Wydatki Bieżące (Moduł Tricount)

- `id: string` (UUID)
- `date: string` (`YYYY-MM-DD`)
- `yearMonth: YearMonth` (indeks do szybkiego filtrowania miesiąca)
- `title: string` (np. `"Zakupy Lidl"`, `"Apteka"`, `"Wyrównanie faktury za prąd 12/2026"`)
- `categoryId: string`
- `totalAmountCents: MoneyCents`
- `paidSource: 'MEMBER_PERSONAL' | 'JOINT_ACCOUNT'`
- `paidByMemberId: string | null` (wypełnione, gdy `paidSource === 'MEMBER_PERSONAL'`)
- `splitMode: 'EQUAL' | 'PROPORTIONAL' | 'EXACT' | 'PERCENTAGE' | 'FULL_FOR_MEMBER'`
- `owedByMember1Cents: MoneyCents` (wyliczona i zapisana dokładna kwota obciążająca Osobę 1)
- `owedByMember2Cents: MoneyCents` (wyliczona i zapisana dokładna kwota obciążająca Osobę 2; suma zawsze równa `totalAmountCents`)
- `notes: string`

#### 2.8. `settlements` – Rozliczenia / Zwroty Długów między Osobami ("Settle Up")

- `id: string` (UUID)
- `date: string` (`YYYY-MM-DD`)
- `yearMonth: YearMonth`
- `fromMemberId: string` (kto oddał pieniądze)
- `toMemberId: string` (kto otrzymał zwrot)
- `amountCents: MoneyCents`
- `note: string` (np. `"Przelew BLIK – wyrównanie wydatków grudzień"`)

---

## 3. Algorytmy Matematyczne

### 3.1. Wyznaczanie Proporcji Przychodów

Dla miesiąca $M$:

1. Sumujemy przychody Osoby 1 ($I_1$) oraz Osoby 2 ($I_2$).
2. Jeśli wybrano tryb `BY_INCOME` i $I_1 + I_2 > 0$:
   $$w_1 = \frac{I_1}{I_1 + I_2}, \quad w_2 = \frac{I_2}{I_1 + I_2}$$
3. Jeśli $I_1 + I_2 = 0$, przyjmujemy $w_1 = 0.5, w_2 = 0.5$.
4. Dla dowolnej kwoty $C$ (w groszach) docelowe udziały groszowe liczymy tak, aby uniknąć zgubienia grosza:
   - $S_1^{\text{raw}} = C \cdot w_1$, $S_2^{\text{raw}} = C \cdot w_2$
   - Jeśli części ułamkowe są równe (`0.5` i `0.5`), nieparzysty 1 grosz przypisujemy osobie o większym przychodzie (lub deterministycznie Osobie 1 przy równych przychodach); w przeciwnym razie zaokrąglamy standardowo $S_1 = \text{ Math.round}(S_1^{\text{raw}})$ oraz $S_2 = C - S_1$.

---

### 3.2. Algorytm Optymalnego Podziału Kosztów (`allocateMonthlyObligations`)

**Cel:** Przypisać rachunki bezpośrednie (`FIXED_BILL` oraz `VARIABLE_BILL`, które nie są opłacane z Konta Wspólnego) do Osoby 1 lub Osoby 2 tak, aby:

1. Uszanować wszystkie rachunki przypięte ręcznie (`PINNED_MEMBER`, np. kredyt zawsze u Osoby 1).
2. Rozdzielić rachunki z trybem `AUTO` tak, aby każda osoba miała swój czytelny zestaw opłat i żeby żadna z osób (o ile to możliwe matematycznie) nie przekroczyła swojego proporcjonalnego udziału $T_k$, dzięki czemu **całe wyrównanie odbywa się wyłącznie poprzez wpłaty na Konto Wspólne** (zero przelewów między partnerami!).

#### Przebieg algorytmu krok po kroku:

1. **Efektywna kwota każdej pozycji $i$:**
   - Jeśli `amountStatus === 'SKIPPED_CYCLE'`, to $c_i = 0$.
   - W przeciwnym razie $c_i = \text{actualAmountCents} \ ?? \ \text{plannedAmountCents}$.
2. **Całkowity koszt budżetu wspólnego:**
   $$C_{\text{total}} = \sum_{i} c_i$$
3. **Docelowy udział finansowy każdej osoby:**
   $$T_1 = \text{round}(C_{\text{total}} \cdot w_1), \quad T_2 = C_{\text{total}} - T_1$$
4. **Pula wymagana na Koncie Wspólnym ($P\_{\text{joint}}$):**
   Suma wszystkich pozycji typu `'JOINT_POOL'` (np. Jedzenie `2 200 zł`, Rezerwa na prąd) powiększona o ewentualne rachunki z `payerMode === 'JOINT_ACCOUNT'`.
5. **Inicjalizacja bezpośrednich płatności osobistych ($D_1, D_2$):**
   - Dla rachunków z `payerMode === 'PINNED_MEMBER'` dodajemy ich kwoty odpowiednio do $D_1$ lub $D_2$.
6. **Optymalny przydział rachunków `AUTO`:**
   - Ponieważ w budżecie domowym liczba rachunków `AUTO` w miesiącu wynosi zwykle od 2 do 15, możemy:
     - Dla $N \le 18$: znaleźć dokładne optimum (podział minimalizujący $\max(0, D_1 - T_1) + \max(0, D_2 - T_2)$, a w drugiej kolejności zbliżający stosunek wpłat na Konto Wspólne do naturalnego bufora).
     - Dla $N > 18$: posortować rachunki `AUTO` malejąco po kwocie i zachłannie przypisywać każdy kolejny rachunek tej osobie $k \in \{1, 2\}$, dla której pozostała przestrzeń $(T_k - D_k)$ jest większa!
7. **Wyliczenie przepływów końcowych (Wpłaty na Konto Wspólne i ewentualne wyrównanie):**
   - **Wariant A (Standardowy: $D_1 \le T_1$ oraz $D_2 \le T_2$):**
     - Wpłata Osoby 1 na Konto Wspólne: $J_1 = T_1 - D_1$
     - Wpłata Osoby 2 na Konto Wspólne: $J_2 = T_2 - D_2$
     - Bezpośredni przelew między partnerami: **`0,00 zł`** (ponieważ $J_1 + J_2 = P_{\text{joint}}$).
   - **Wariant B (Przeciążenie jednej osoby, np. $D_1 > T_1$ przez wysoki kredyt):**
     - Wpłata Osoby 1 na Konto Wspólne: $J_1 = 0$
     - Wpłata Osoby 2 na Konto Wspólne: $J_2 = P_{\text{joint}}$
     - Przelew wyrównujący od Osoby 2 bezpośrednio do Osoby 1: $R_{2 \to 1} = D_1 - T_1$.

---

### 3.3. Kalkulator Salda Tricount (z obsługą Konta Wspólnego!)

Niech saldo $B$ oznacza kwotę netto (w groszach), jaką **Osoba 2 jest winna Osobie 1**:

- Jeśli $B > 0$: Osoba 2 jest winna Osobie 1 kwotę $B$.
- Jeśli $B < 0$: Osoba 1 jest winna Osobie 2 kwotę $|B|$.
- Jeśli $B = 0$: Obie osoby są rozliczone na zero.

Jak pojedyncza operacja wpływa na saldo $B$?

1. **Wydatek opłacony z konta osobistego Osoby 1 (`paidSource = 'MEMBER_PERSONAL'`, `paidBy = Member 1`):**
   - Osoba 1 wyłożyła całą kwotę `total`, z czego część należąca do Osoby 2 wynosi `owedByMember2Cents`.
   - Zmiana salda: $\Delta B = +\text{owedByMember2Cents}$.
2. **Wydatek opłacony z konta osobistego Osoby 2 (`paidSource = 'MEMBER_PERSONAL'`, `paidBy = Member 2`):**
   - Osoba 2 wyłożyła całą kwotę `total`, z czego część należąca do Osoby 1 wynosi `owedByMember1Cents`.
   - Zmiana salda: $\Delta B = -\text{owedByMember1Cents}$.
3. **Wydatek opłacony kartą z Konta Wspólnego (`paidSource = 'JOINT_ACCOUNT'`):**
   - Konto Wspólne zostało już wcześniej zasilone przez obie osoby w ich docelowej proporcji budżetowej!
   - Jeśli wydatek z Konta Wspólnego jest **wspólny w tej samej proporcji** -> $\Delta B = 0$ (wydatek po prostu pomniejsza pulę Konta Wspólnego i trafia do statystyk wydatków w `analytics`!).
   - Jeśli jednak ktoś zapłacił kartą do Konta Wspólnego za **swój wydatek prywatny** (`FULL_FOR_MEMBER`, np. Osoba 1 kupiła coś tylko dla siebie za $X$ ze wspólnej karty, w której udział Osoby 2 wynosił $w_2$): opcjonalnie można zarejestrować zwrot na Konto Wspólne lub korektę $\Delta B = -\text{round}(X \cdot w_2)$. W MVP dla przejrzystości:
     - Wydatki wspólne z `JOINT_ACCOUNT` mają wpływ na budżet/analitykę (`\Delta B = 0`).
     - Wydatki prywatne z `JOINT_ACCOUNT` generują pozycję "Do zwrotu na Konto Wspólne" lub korektę między partnerami wg wybranej opcji w formularzu.
4. **Rozliczenie / Przelew zwrotny (`Settlement`):**
   - Jeśli Osoba 2 przelała Osobie 1 kwotę $S$: $\Delta B = -S$.
   - Jeśli Osoba 1 przelała Osobie 2 kwotę $S$: $\Delta B = +S$.

---

### 3.4. Analiza Płynności Terminowej (Cashflow Check w Harmonogramie)

Ponieważ każdy przychód ma `expectedDayOfMonth` (np. `10. dzień`), a każda opłata ma `dueDate` (np. kredyt `05.12` albo `10.12`, prąd `24.12`), aplikacja sortuje zdarzenia miesiąca chronologicznie `1..31` dla każdej osoby:

- Wylicza sumę zobowiązań danej osoby przypadających **przed** dniem jej głównej wypłaty (`dueDay < incomeDay`).
- Jeśli osoba ma opłaty wymagalne przed wpływem pensji (np. czynsz płatny do `5.` dnia miesiąca, a wypłata wpływa `10.` dnia), harmonogram wyświetla czytelny komunikat: _"Wymagany bufor na koncie Osoby B przed 10. dniem miesiąca: 800,00 zł"_.
