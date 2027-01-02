import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS, MatDialog } from '@angular/material/dialog';
import { MAT_TABS_CONFIG } from '@angular/material/tabs';
import { HouseholdDirectorySnapshot } from '@finances-app/shared/data/household-directory.model';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { createOnboardingPayload } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { flushComponentUi } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HouseholdSetupPageComponent } from './household-setup-page.component';
import { HouseholdSetupPageObject } from './household-setup-page.po';

interface SetupOptions {
    preload?: boolean;
    seedOnboarding?: boolean;
    failLoadWith?: Error;
    deferLoad?: boolean;
}

describe('HouseholdSetupPageComponent', () => {
    let overlayContainer: Nullable<OverlayContainer> = null;
    let dialog: Nullable<MatDialog> = null;

    afterEach(() => {
        dialog?.closeAll();
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        dialog = null;
        vi.restoreAllMocks();
    });

    async function setup(options: SetupOptions = {}) {
        const repo = new FakeHouseholdDirectoryRepository();
        const shouldSeed = options.seedOnboarding ?? true;
        const shouldPreload = options.preload ?? true;
        let resolveDeferredLoad: Nullable<(snapshot: HouseholdDirectorySnapshot) => void> = null;

        if (shouldSeed) {
            await repo.completeOnboarding(createOnboardingPayload());
        }

        if (options.failLoadWith) {
            repo.failNextLoadWith = options.failLoadWith;
        }

        if (options.deferLoad) {
            vi.spyOn(repo, 'getActiveSnapshot').mockReturnValueOnce(
                new Promise<HouseholdDirectorySnapshot>((resolve) => {
                    resolveDeferredLoad = resolve;
                }),
            );
        }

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

        if (shouldPreload) {
            await store.ensureLoaded();
        }

        const fixture: ComponentFixture<HouseholdSetupPageComponent> = TestBed.createComponent(
            HouseholdSetupPageComponent,
        );
        const page = new HouseholdSetupPageObject(fixture, fixture.nativeElement as HTMLElement);

        if (!shouldPreload && !options.deferLoad) {
            await flushComponentUi(fixture);
        } else {
            fixture.detectChanges();
            await fixture.whenStable();
        }

        return {
            fixture,
            page,
            store,
            repo,
            resolveDeferredLoad: (snapshot: HouseholdDirectorySnapshot) => {
                resolveDeferredLoad?.(snapshot);
            },
        };
    }

    it('renders a loading spinner while the household directory is loading', async () => {
        const { fixture, page, resolveDeferredLoad } = await setup({
            preload: false,
            deferLoad: true,
        });

        expect(page.loadingSpinner).not.toBeNull();
        expect(page.errorAlert).toBeNull();

        resolveDeferredLoad({ members: [], paymentDestinations: [], categories: [] });
        await flushComponentUi(fixture);
    });

    it('renders an error alert and retries loading when the retry button is clicked', async () => {
        const { page, store } = await setup({
            preload: false,
            failLoadWith: new Error('Brak dostępu do IndexedDB'),
        });

        expect(page.errorAlert?.textContent).toContain('Brak dostępu do IndexedDB');

        await page.clickRetryLoad();

        expect(store.state()).toEqual({ status: 'success' });
        expect(page.errorAlert).toBeNull();
        expect(page.tabLabels).toEqual(['Domownicy', 'Konta i odbiorcy', 'Kategorie']);
    });

    it('renders 3 tabs and saves edited member names through HouseholdDirectoryStore', async () => {
        const { page, store } = await setup();

        expect(page.tabLabels).toEqual(['Domownicy', 'Konta i odbiorcy', 'Kategorie']);

        await page.updateMemberName(1, 'Jan K.');
        await page.saveMembers();

        expect(store.members()[0].name).toBe('Jan K.');
    });

    it('adds an external payee via dialog', async () => {
        const { page, store } = await setup();

        await page.openTab('Konta i odbiorcy');
        await page.openAddDestination('EXTERNAL_PAYEE');
        await page.fillDestinationDialog('Wspólnota mieszkaniowa', '12 3456 7890');

        expect(page.dialogDestinationSubmitButton.disabled).toBe(false);

        await page.submitDestinationDialog();

        expect(store.externalPayees()).toHaveLength(1);
        expect(store.externalPayees()[0].name).toBe('Wspólnota mieszkaniowa');
        expect(store.externalPayees()[0].accountNumberOrHint).toBe('12 3456 7890');
    });

    it('edits an existing external payee via dialog', async () => {
        const { page, store } = await setup();
        const payee = await store.savePaymentDestination({
            name: 'Wspólnota mieszkaniowa',
            kind: 'EXTERNAL_PAYEE',
            ownerMemberId: null,
            accountNumberOrHint: '12 3456 7890',
        });

        await page.openTab('Konta i odbiorcy');
        await page.openEditDestination(payee.id);
        await page.fillDestinationDialog('Wspólnota Słoneczna');
        await page.submitDestinationDialog();

        expect(store.externalPayees()[0].name).toBe('Wspólnota Słoneczna');
    });

    it('soft-deletes an external payee via confirmation dialog', async () => {
        const { page, store, repo } = await setup();
        const payee = await store.savePaymentDestination({
            name: 'Wspólnota mieszkaniowa',
            kind: 'EXTERNAL_PAYEE',
            ownerMemberId: null,
            accountNumberOrHint: '',
        });

        await page.openTab('Konta i odbiorcy');
        await page.openDeleteDestination(payee.id);
        await page.confirmDelete();

        expect(store.externalPayees()).toHaveLength(0);
        expect(
            repo.paymentDestinations.find((item) => item.id === payee.id)?.deletedAt,
        ).not.toBeNull();
    });

    it('keeps the destination dialog open when saving fails', async () => {
        const { page, store } = await setup();

        vi.spyOn(store, 'savePaymentDestination').mockRejectedValueOnce(
            new Error('Nie udało się zapisać konta.'),
        );

        await page.openTab('Konta i odbiorcy');
        await page.openAddDestination('EXTERNAL_PAYEE');
        await page.fillDestinationDialog('Wspólnota mieszkaniowa');
        await page.submitDestinationDialog();

        expect(store.savePaymentDestination).toHaveBeenCalledOnce();
        expect(store.externalPayees()).toHaveLength(0);
        expect(page.dialogDestinationNameInput).not.toBeNull();
    });

    it('adds a custom category with chosen icon via dialog', async () => {
        const { page, store } = await setup();

        await page.openTab('Kategorie');
        await page.openAddCategory();
        await page.fillCategoryDialog('Zwierzęta', 'icon-pets');

        expect(page.dialogCategorySubmitButton.disabled).toBe(false);

        await page.submitCategoryDialog();

        const created = store.categories().find((category) => category.name === 'Zwierzęta');

        expect(created).toBeDefined();
        expect(created?.icon).toBe('pets');
        expect(created?.isSystem).toBe(false);
    });

    it('edits a system category via dialog', async () => {
        const { page, store } = await setup();
        const systemCategory = store.categories().find((category) => category.isSystem);

        if (!systemCategory) {
            throw new Error('Expected at least one seeded system category.');
        }

        await page.openTab('Kategorie');
        await page.openEditCategory(systemCategory.id);
        await page.fillCategoryDialog('Kredyt mieszkaniowy');
        await page.submitCategoryDialog();

        expect(store.categories().find((category) => category.id === systemCategory.id)?.name).toBe(
            'Kredyt mieszkaniowy',
        );
    });

    it('soft-deletes a custom category via confirmation dialog', async () => {
        const { page, store, repo } = await setup();
        const customCategory = await store.saveCategory({ name: 'Zwierzęta', icon: 'pets' });

        await page.openTab('Kategorie');
        await page.openDeleteCategory(customCategory.id);
        await page.confirmDelete();

        expect(
            store.categories().find((category) => category.id === customCategory.id),
        ).toBeUndefined();
        expect(
            repo.categories.find((category) => category.id === customCategory.id)?.deletedAt,
        ).not.toBeNull();
    });
});
