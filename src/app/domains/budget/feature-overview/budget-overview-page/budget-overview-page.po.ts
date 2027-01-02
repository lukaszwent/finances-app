import {
    flushComponentUi,
    normalizeWhitespace,
    queryRequired,
    setInputValue,
    StableFixture,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export class BudgetOverviewPageObject {
    private readonly fixture: StableFixture;
    private readonly root: HTMLElement;

    constructor(fixture: StableFixture, root: HTMLElement) {
        this.fixture = fixture;
        this.root = root;
    }

    public get loadingSpinner(): Nullable<HTMLElement> {
        return this.root.querySelector<HTMLElement>('mat-spinner');
    }

    public get errorAlert(): Nullable<HTMLElement> {
        return this.root.querySelector<HTMLElement>('[role="alert"]');
    }

    public get copyRecurringButton(): Nullable<HTMLButtonElement> {
        return this.root.querySelector<HTMLButtonElement>(
            'button[data-testid="copy-recurring-btn"]',
        );
    }

    public get member1Percent(): string {
        return normalizeWhitespace(
            queryRequired<HTMLElement>(this.root, '[data-testid="ratio-member-percent-0"]')
                .textContent ?? '',
        );
    }

    public get member2Percent(): string {
        return normalizeWhitespace(
            queryRequired<HTMLElement>(this.root, '[data-testid="ratio-member-percent-1"]')
                .textContent ?? '',
        );
    }

    public async clickRetryLoad(): Promise<void> {
        const alert = queryRequired<HTMLElement>(this.root, '[role="alert"]');

        queryRequired<HTMLButtonElement>(alert, 'button').click();
        await flushComponentUi(this.fixture);
    }

    public async openAddIncome(prefix: 'member1' | 'member2'): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="add-income-${prefix}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async fillAndSubmitIncomeDialog(
        title: string,
        amountPln: string,
        day: string,
    ): Promise<void> {
        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="income-title"]'),
            title,
        );
        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="income-amount"]'),
            amountPln,
        );
        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="income-day"]'),
            day,
        );
        await flushComponentUi(this.fixture);

        queryRequired<HTMLButtonElement>(document, 'button[data-testid="income-submit"]').click();
        await flushComponentUi(this.fixture);
    }

    public async openEditIncome(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="edit-income-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async clickDeleteIncome(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="delete-income-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async clickToggleReceived(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="toggle-received-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async clickCopyRecurring(): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            'button[data-testid="copy-recurring-btn"]',
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async selectRatioMode(mode: 'BY_INCOME' | 'CUSTOM'): Promise<void> {
        const testId = mode === 'CUSTOM' ? 'ratio-mode-custom' : 'ratio-mode-by-income';

        queryRequired<HTMLButtonElement>(this.root, `[data-testid="${testId}"] button`).click();
        await flushComponentUi(this.fixture);
    }

    public async setCustomPercent(percent: string): Promise<void> {
        const input = queryRequired<HTMLInputElement>(
            this.root,
            'input[data-testid="ratio-custom-input-0"]',
        );

        input.value = percent;
        input.dispatchEvent(new Event('change'));
        await flushComponentUi(this.fixture);
    }
}
