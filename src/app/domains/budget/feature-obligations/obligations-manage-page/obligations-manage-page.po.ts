import {
    flushComponentUi,
    queryRequired,
    setInputValue,
    StableFixture,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export class ObligationsManagePageObject {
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

    public get backLink(): Nullable<HTMLAnchorElement> {
        return this.root.querySelector<HTMLAnchorElement>('a[data-testid="back-to-budget"]');
    }

    public async clickRetryLoad(): Promise<void> {
        const alert = queryRequired<HTMLElement>(this.root, '[role="alert"]');

        queryRequired<HTMLButtonElement>(alert, 'button').click();
        await flushComponentUi(this.fixture);
    }

    public async openTab(label: string): Promise<void> {
        const target = Array.from(this.root.querySelectorAll<HTMLElement>('[role="tab"]')).find(
            (tab) => tab.textContent?.includes(label),
        );

        if (!target) {
            throw new Error(`Expected tab containing label "${label}" to exist.`);
        }

        target.click();
        await flushComponentUi(this.fixture);
    }

    public async openAddObligationDialog(): Promise<void> {
        queryRequired<HTMLButtonElement>(this.root, 'button[data-testid="add-obligation"]').click();
        await flushComponentUi(this.fixture);
    }

    public async selectOptionInDialog(testId: string, optionLabel: string): Promise<void> {
        const select = queryRequired<HTMLElement>(document, `[data-testid="${testId}"]`);

        select.click();
        await flushComponentUi(this.fixture);

        const option = Array.from(document.querySelectorAll<HTMLElement>('mat-option')).find(
            (item) => item.textContent?.trim() === optionLabel,
        );

        if (!option) {
            throw new Error(`Expected mat-option "${optionLabel}" in dialog to exist.`);
        }

        option.click();
        await flushComponentUi(this.fixture);
    }

    public async fillObligationDialog(fields: {
        name: string;
        amountPln: string;
        dueDay: string;
        kindLabel?: string;
        cycleLabel?: string;
        strategyLabel?: string;
    }): Promise<void> {
        if (fields.kindLabel) {
            await this.selectOptionInDialog('obl-kind', fields.kindLabel);
        }

        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="obl-name"]'),
            fields.name,
        );
        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="obl-amount"]'),
            fields.amountPln,
        );
        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="obl-due-day"]'),
            fields.dueDay,
        );
        await flushComponentUi(this.fixture);

        if (fields.cycleLabel) {
            await this.selectOptionInDialog('obl-cycle', fields.cycleLabel);
        }

        if (fields.strategyLabel) {
            await this.selectOptionInDialog('obl-strategy', fields.strategyLabel);
        }
    }

    public async submitObligationDialog(): Promise<void> {
        queryRequired<HTMLButtonElement>(document, 'button[data-testid="obl-submit"]').click();
        await flushComponentUi(this.fixture);
    }

    public async openChangeAmountDialog(obligationId: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="change-amount-${obligationId}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async submitRateUpdateDialog(
        amountPln: string,
        scope: 'CURRENT_MONTH_ONLY' | 'CURRENT_AND_FUTURE_TEMPLATE',
    ): Promise<void> {
        setInputValue(
            queryRequired<HTMLInputElement>(document, 'input[data-testid="rate-amount"]'),
            amountPln,
        );

        const radioTestId =
            scope === 'CURRENT_AND_FUTURE_TEMPLATE'
                ? 'scope-current-and-future'
                : 'scope-current-only';
        const radioHost = queryRequired<HTMLElement>(document, `[data-testid="${radioTestId}"]`);
        const radioInput = queryRequired<HTMLInputElement>(radioHost, 'input[type="radio"]');

        radioInput.click();
        await flushComponentUi(this.fixture);

        queryRequired<HTMLButtonElement>(document, 'button[data-testid="rate-submit"]').click();
        await flushComponentUi(this.fixture);
    }

    public async activateSkippedObligation(obligationId: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="activate-obligation-${obligationId}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async openDeleteTemplateDialog(templateId: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="delete-template-${templateId}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async confirmDeleteTemplate(): Promise<void> {
        queryRequired<HTMLButtonElement>(
            document,
            'button[data-testid="confirm-delete-template"]',
        ).click();
        await flushComponentUi(this.fixture);
    }
}
