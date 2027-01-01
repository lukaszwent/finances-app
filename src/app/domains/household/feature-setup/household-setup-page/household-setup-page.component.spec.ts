import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS, MatDialog } from '@angular/material/dialog';
import { MAT_TABS_CONFIG } from '@angular/material/tabs';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HouseholdSetupPageComponent } from './household-setup-page.component';

function setInputValue(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
}

async function flushUi(fixture: ComponentFixture<HouseholdSetupPageComponent>): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
}

async function openTab(
    fixture: ComponentFixture<HouseholdSetupPageComponent>,
    label: string,
): Promise<void> {
    const el = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
    const target = tabs.find((tab) => tab.textContent?.includes(label));

    expect(target).toBeDefined();
    target?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
}

describe('HouseholdSetupPageComponent', () => {
    let overlayContainer: OverlayContainer | null = null;
    let dialog: MatDialog | null = null;

    afterEach(() => {
        dialog?.closeAll();
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        dialog = null;
    });

    async function setup() {
        const repo = new FakeHouseholdDirectoryRepository();

        await repo.completeOnboarding({
            jointAccountName: 'Konto wspólne',
            jointAccountHint: '',
            members: [
                {
                    name: 'Jan',
                    colorHex: '#1565C0',
                    personalAccountName: 'mBank Jan',
                    personalAccountHint: '',
                },
                {
                    name: 'Ania',
                    colorHex: '#AD1457',
                    personalAccountName: 'PKO Ania',
                    personalAccountHint: '',
                },
            ],
        });

        TestBed.configureTestingModule({
            imports: [HouseholdSetupPageComponent],
            providers: [
                { provide: HouseholdDirectoryRepository, useValue: repo },
                { provide: MAT_TABS_CONFIG, useValue: { animationDuration: '0ms' } },
                {
                    provide: MAT_DIALOG_DEFAULT_OPTIONS,
                    useValue: { enterAnimationDuration: '0ms', exitAnimationDuration: '0ms' },
                },
            ],
        });

        overlayContainer = TestBed.inject(OverlayContainer);
        dialog = TestBed.inject(MatDialog);

        const store = TestBed.inject(HouseholdDirectoryStore);

        await store.ensureLoaded();

        const fixture: ComponentFixture<HouseholdSetupPageComponent> = TestBed.createComponent(
            HouseholdSetupPageComponent,
        );

        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, store, repo };
    }

    it('renders 3 tabs and saves edited member names through HouseholdDirectoryStore', async () => {
        const { fixture, store } = await setup();
        const el = fixture.nativeElement as HTMLElement;
        const tabLabels = Array.from(el.querySelectorAll('[role="tab"]')).map((t) =>
            t.textContent?.trim(),
        );

        expect(tabLabels).toEqual(['Domownicy', 'Konta i odbiorcy', 'Kategorie']);

        const name1 = el.querySelector<HTMLInputElement>('input[data-testid="edit-member1-name"]');

        expect(name1).not.toBeNull();
        setInputValue(name1!, 'Jan K.');
        fixture.detectChanges();
        await fixture.whenStable();

        el.querySelector<HTMLButtonElement>('button[data-testid="save-members"]')?.click();
        await fixture.whenStable();

        expect(store.members()[0].name).toBe('Jan K.');
    });

    it('adds, edits, and soft-deletes an external payee via dialogs', async () => {
        const { fixture, store, repo } = await setup();
        const el = fixture.nativeElement as HTMLElement;

        await openTab(fixture, 'Konta i odbiorcy');

        const addPayeeBtn = el.querySelector<HTMLButtonElement>(
            'button[data-testid="add-EXTERNAL_PAYEE"]',
        );

        expect(addPayeeBtn).not.toBeNull();
        addPayeeBtn?.click();
        fixture.detectChanges();
        await fixture.whenStable();

        const nameInput = document.querySelector<HTMLInputElement>(
            'input[data-testid="dest-name"]',
        );
        const hintInput = document.querySelector<HTMLInputElement>(
            'input[data-testid="dest-hint"]',
        );

        expect(nameInput).not.toBeNull();
        setInputValue(nameInput!, 'Wspólnota mieszkaniowa');
        setInputValue(hintInput!, '12 3456 7890');
        fixture.detectChanges();
        await fixture.whenStable();

        const destSubmit = document.querySelector<HTMLButtonElement>(
            'button[data-testid="dest-submit"]',
        );

        expect(destSubmit).not.toBeNull();
        expect(destSubmit?.disabled).toBe(false);
        destSubmit?.click();
        await flushUi(fixture);

        expect(store.externalPayees()).toHaveLength(1);
        expect(store.externalPayees()[0].name).toBe('Wspólnota mieszkaniowa');
        expect(store.externalPayees()[0].accountNumberOrHint).toBe('12 3456 7890');

        const payeeId = store.externalPayees()[0].id;

        el.querySelector<HTMLButtonElement>(
            `button[data-testid="edit-destination-${payeeId}"]`,
        )?.click();
        await flushUi(fixture);

        const editNameInput = document.querySelector<HTMLInputElement>(
            'input[data-testid="dest-name"]',
        );

        setInputValue(editNameInput!, 'Wspólnota Słoneczna');
        await flushUi(fixture);

        document.querySelector<HTMLButtonElement>('button[data-testid="dest-submit"]')?.click();
        await flushUi(fixture);

        expect(store.externalPayees()[0].name).toBe('Wspólnota Słoneczna');

        el.querySelector<HTMLButtonElement>(
            `button[data-testid="delete-destination-${payeeId}"]`,
        )?.click();
        await flushUi(fixture);

        document.querySelector<HTMLButtonElement>('button[data-testid="confirm-delete"]')?.click();
        await flushUi(fixture);

        expect(store.externalPayees()).toHaveLength(0);
        expect(repo.paymentDestinations.find((d) => d.id === payeeId)?.deletedAt).not.toBeNull();
    });

    it('keeps the destination dialog open when saving fails', async () => {
        const { fixture, store } = await setup();
        const el = fixture.nativeElement as HTMLElement;

        vi.spyOn(store, 'savePaymentDestination').mockRejectedValueOnce(
            new Error('Nie udało się zapisać konta.'),
        );

        await openTab(fixture, 'Konta i odbiorcy');

        el.querySelector<HTMLButtonElement>('button[data-testid="add-EXTERNAL_PAYEE"]')?.click();
        await flushUi(fixture);

        const nameInput = document.querySelector<HTMLInputElement>(
            'input[data-testid="dest-name"]',
        );

        setInputValue(nameInput!, 'Wspólnota mieszkaniowa');
        await flushUi(fixture);

        document.querySelector<HTMLButtonElement>('button[data-testid="dest-submit"]')?.click();
        await flushUi(fixture);

        expect(store.savePaymentDestination).toHaveBeenCalledOnce();
        expect(store.externalPayees()).toHaveLength(0);
        expect(document.querySelector('input[data-testid="dest-name"]')).not.toBeNull();
    });

    it('adds a custom category with chosen icon, edits a system category, and soft-deletes the custom category', async () => {
        const { fixture, store, repo } = await setup();
        const el = fixture.nativeElement as HTMLElement;

        await openTab(fixture, 'Kategorie');

        const addCategoryBtn = el.querySelector<HTMLButtonElement>(
            'button[data-testid="add-category"]',
        );

        expect(addCategoryBtn).not.toBeNull();
        addCategoryBtn?.click();
        await flushUi(fixture);

        const catName = document.querySelector<HTMLInputElement>(
            'input[data-testid="category-name"]',
        );

        expect(catName).not.toBeNull();
        setInputValue(catName!, 'Zwierzęta');
        document.querySelector<HTMLButtonElement>('button[data-testid="icon-pets"]')?.click();
        await flushUi(fixture);

        const catSubmit = document.querySelector<HTMLButtonElement>(
            'button[data-testid="category-submit"]',
        );

        expect(catSubmit).not.toBeNull();
        expect(catSubmit?.disabled).toBe(false);
        catSubmit?.click();
        await flushUi(fixture);

        const created = store.categories().find((c) => c.name === 'Zwierzęta');

        expect(created).toBeDefined();
        expect(created?.icon).toBe('pets');
        expect(created?.isSystem).toBe(false);

        const sysCat = store.categories().find((c) => c.isSystem)!;

        el.querySelector<HTMLButtonElement>(
            `button[data-testid="edit-category-${sysCat.id}"]`,
        )?.click();
        await flushUi(fixture);

        const sysNameInput = document.querySelector<HTMLInputElement>(
            'input[data-testid="category-name"]',
        );

        setInputValue(sysNameInput!, 'Kredyt mieszkaniowy');
        await flushUi(fixture);

        document.querySelector<HTMLButtonElement>('button[data-testid="category-submit"]')?.click();
        await flushUi(fixture);

        expect(store.categories().find((c) => c.id === sysCat.id)?.name).toBe(
            'Kredyt mieszkaniowy',
        );

        el.querySelector<HTMLButtonElement>(
            `button[data-testid="delete-category-${created!.id}"]`,
        )?.click();
        await flushUi(fixture);

        document.querySelector<HTMLButtonElement>('button[data-testid="confirm-delete"]')?.click();
        await flushUi(fixture);

        expect(store.categories().find((c) => c.id === created!.id)).toBeUndefined();
        expect(repo.categories.find((c) => c.id === created!.id)?.deletedAt).not.toBeNull();
    });
});
