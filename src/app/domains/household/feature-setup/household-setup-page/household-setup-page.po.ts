import { PaymentDestinationKind } from '@finances-app/shared/data/payment-destination.model';
import {
    flushComponentUi,
    queryRequired,
    setInputValue,
    StableFixture,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export class HouseholdSetupPageObject {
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

    public get tabLabels(): string[] {
        return Array.from(this.root.querySelectorAll<HTMLElement>('[role="tab"]')).map(
            (tab) => tab.textContent?.trim() ?? '',
        );
    }

    public get dialogDestinationNameInput(): Nullable<HTMLInputElement> {
        return document.querySelector<HTMLInputElement>('input[data-testid="dest-name"]');
    }

    public get dialogDestinationSubmitButton(): HTMLButtonElement {
        return queryRequired<HTMLButtonElement>(document, 'button[data-testid="dest-submit"]');
    }

    public get dialogCategorySubmitButton(): HTMLButtonElement {
        return queryRequired<HTMLButtonElement>(document, 'button[data-testid="category-submit"]');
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
        this.fixture.detectChanges();
        await this.fixture.whenStable();
        this.fixture.detectChanges();
    }

    public async updateMemberName(index: number, value: string): Promise<void> {
        const input = queryRequired<HTMLInputElement>(
            this.root,
            `input[data-testid="edit-member${index}-name"]`,
        );

        setInputValue(input, value);
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async saveMembers(): Promise<void> {
        queryRequired<HTMLButtonElement>(this.root, 'button[data-testid="save-members"]').click();
        await this.fixture.whenStable();
    }

    public async openAddDestination(kind: PaymentDestinationKind): Promise<void> {
        queryRequired<HTMLButtonElement>(this.root, `button[data-testid="add-${kind}"]`).click();
        await flushComponentUi(this.fixture);
    }

    public async openEditDestination(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="edit-destination-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async openDeleteDestination(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="delete-destination-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async fillDestinationDialog(name: string, hint?: string): Promise<void> {
        const nameInput = queryRequired<HTMLInputElement>(
            document,
            'input[data-testid="dest-name"]',
        );

        setInputValue(nameInput, name);

        if (hint !== undefined) {
            const hintInput = queryRequired<HTMLInputElement>(
                document,
                'input[data-testid="dest-hint"]',
            );

            setInputValue(hintInput, hint);
        }

        await flushComponentUi(this.fixture);
    }

    public async submitDestinationDialog(): Promise<void> {
        this.dialogDestinationSubmitButton.click();
        await flushComponentUi(this.fixture);
    }

    public async openAddCategory(): Promise<void> {
        queryRequired<HTMLButtonElement>(this.root, 'button[data-testid="add-category"]').click();
        await flushComponentUi(this.fixture);
    }

    public async openEditCategory(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="edit-category-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async openDeleteCategory(id: string): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            `button[data-testid="delete-category-${id}"]`,
        ).click();
        await flushComponentUi(this.fixture);
    }

    public async fillCategoryDialog(name: string, iconTestId?: string): Promise<void> {
        const nameInput = queryRequired<HTMLInputElement>(
            document,
            'input[data-testid="category-name"]',
        );

        setInputValue(nameInput, name);

        if (iconTestId) {
            queryRequired<HTMLButtonElement>(
                document,
                `button[data-testid="${iconTestId}"]`,
            ).click();
        }

        await flushComponentUi(this.fixture);
    }

    public async submitCategoryDialog(): Promise<void> {
        this.dialogCategorySubmitButton.click();
        await flushComponentUi(this.fixture);
    }

    public async confirmDelete(): Promise<void> {
        queryRequired<HTMLButtonElement>(document, 'button[data-testid="confirm-delete"]').click();
        await flushComponentUi(this.fixture);
    }
}
