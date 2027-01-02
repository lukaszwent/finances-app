import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS, MatDialog } from '@angular/material/dialog';
import { MAT_TABS_CONFIG } from '@angular/material/tabs';
import { provideRouter } from '@angular/router';
import { CURRENT_DATE_PROVIDER } from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import {
    createCategory,
    createMember,
    createPaymentDestination,
} from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    flushComponentUi,
    normalizeWhitespace,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ObligationsRepository } from '../../data/obligations.repository';
import { FakeObligationsRepository } from '../../data/obligations/obligations-repository.fake';
import { ObligationsManagePageComponent } from './obligations-manage-page.component';
import { ObligationsManagePageObject } from './obligations-manage-page.po';

describe('ObligationsManagePageComponent', () => {
    let dialog: Nullable<MatDialog> = null;
    let overlayContainer: Nullable<OverlayContainer> = null;

    afterEach(() => {
        dialog?.closeAll();
        overlayContainer?.getContainerElement().replaceChildren();
        dialog = null;
        overlayContainer = null;
        vi.restoreAllMocks();
    });

    async function setup(
        options: {
            failLoad?: boolean;
            seed?: (obligationsRepo: FakeObligationsRepository) => void;
        } = {},
    ) {
        const obligationsRepo = new FakeObligationsRepository();
        const householdRepo = new FakeHouseholdDirectoryRepository();

        householdRepo.members = [
            createMember({ id: 'm-1', name: 'Jan', roleOrder: 1 }),
            createMember({ id: 'm-2', name: 'Ania', roleOrder: 2 }),
        ];
        householdRepo.categories = [
            createCategory({ id: 'cat-housing', name: 'Mieszkanie', isSystem: true }),
            createCategory({ id: 'cat-utilities', name: 'Media', isSystem: true }),
            createCategory({ id: 'cat-food', name: 'Jedzenie', isSystem: true }),
        ];
        householdRepo.paymentDestinations = [
            createPaymentDestination({
                id: 'dest-joint',
                name: 'Konto wspólne',
                kind: 'JOINT_ACCOUNT',
            }),
            createPaymentDestination({
                id: 'dest-hoa',
                name: 'Wspólnota',
                kind: 'EXTERNAL_PAYEE',
            }),
        ];

        options.seed?.(obligationsRepo);

        if (options.failLoad) {
            obligationsRepo.failNextLoadWith = new Error('Brak dostępu do IndexedDB');
        }

        await TestBed.configureTestingModule({
            imports: [ObligationsManagePageComponent],
            providers: [
                provideRouter([]),
                { provide: ObligationsRepository, useValue: obligationsRepo },
                { provide: HouseholdDirectoryRepository, useValue: householdRepo },
                { provide: MAT_TABS_CONFIG, useValue: { animationDuration: '0ms' } },
                {
                    provide: MAT_DIALOG_DEFAULT_OPTIONS,
                    useValue: { enterAnimationDuration: '0ms', exitAnimationDuration: '0ms' },
                },
                {
                    provide: CURRENT_DATE_PROVIDER,
                    useValue: () => new Date('2026-04-10T10:00:00Z'),
                },
            ],
        }).compileComponents();

        dialog = TestBed.inject(MatDialog);
        overlayContainer = TestBed.inject(OverlayContainer);

        await TestBed.inject(HouseholdDirectoryStore).ensureLoaded();

        const fixture = TestBed.createComponent(ObligationsManagePageComponent);
        const po = new ObligationsManagePageObject(fixture, fixture.nativeElement as HTMLElement);

        await flushComponentUi(fixture);

        return { fixture, po, obligationsRepo };
    }

    it('shows error alert with retry when loading fails and recovers on retry', async () => {
        const { po } = await setup({ failLoad: true });

        expect(po.errorAlert?.textContent).toContain('Brak dostępu do IndexedDB');

        await po.clickRetryLoad();

        expect(po.errorAlert).toBeNull();
        expect(po.backLink?.getAttribute('href')).toBe('/budget');
    });

    it('creates fixed, variable, and joint pool templates and materializes them in the current month', async () => {
        const { fixture, po, obligationsRepo } = await setup();

        await po.openAddObligationDialog();
        await po.fillObligationDialog({
            name: 'Czynsz',
            amountPln: '900,00',
            dueDay: '10',
            kindLabel: 'Rachunek stały',
        });
        await po.submitObligationDialog();

        await po.openAddObligationDialog();
        await po.fillObligationDialog({
            name: 'Prąd PGE',
            amountPln: '300,00',
            dueDay: '20',
            kindLabel: 'Rachunek zmienny',
            cycleLabel: 'Dwumiesięczny',
            strategyLabel: 'Tylko po fakturze',
        });
        await po.submitObligationDialog();

        await po.openAddObligationDialog();
        await po.fillObligationDialog({
            name: 'Jedzenie',
            amountPln: '2000,00',
            dueDay: '1',
            kindLabel: 'Pula wspólna',
        });
        await po.submitObligationDialog();

        const pageText = normalizeWhitespace(
            (fixture.nativeElement as HTMLElement).textContent ?? '',
        );

        expect(obligationsRepo.templates).toHaveLength(3);
        expect(obligationsRepo.monthlyObligations).toHaveLength(3);
        expect(pageText).toContain('Czynsz');
        expect(pageText).toContain('Prąd PGE');
        expect(pageText).toContain('Jedzenie');
        expect(pageText).toContain('2000,00 zł');
    });

    it('updates current month and template without modifying past month when choosing CURRENT_AND_FUTURE_TEMPLATE', async () => {
        const { po, obligationsRepo } = await setup({
            seed: (repo) => {
                repo.templates = [
                    {
                        id: 'tpl-hoa',
                        createdAt: 1_000,
                        updatedAt: 1_000,
                        deletedAt: null,
                        name: 'Czynsz',
                        categoryId: 'cat-housing',
                        kind: 'FIXED_BILL',
                        defaultAmountCents: 90_000,
                        dueDayOfMonth: 10,
                        paymentDestinationId: 'dest-hoa',
                        payerAssignmentMode: 'AUTO_OPTIMAL',
                        pinnedMemberId: null,
                        billingCycle: 'MONTHLY',
                        variableStrategy: 'NONE',
                        isActive: true,
                        activeFromMonth: '2026-01',
                    },
                ];
                repo.monthlyObligations = [
                    {
                        id: 'obl-mar',
                        createdAt: 1_000,
                        updatedAt: 1_000,
                        deletedAt: null,
                        yearMonth: '2026-03',
                        templateId: 'tpl-hoa',
                        name: 'Czynsz',
                        categoryId: 'cat-housing',
                        kind: 'FIXED_BILL',
                        dueDate: '2026-03-10',
                        paymentDestinationId: 'dest-hoa',
                        plannedAmountCents: 90_000,
                        actualAmountCents: 90_000,
                        amountStatus: 'CONFIRMED',
                        payerMode: 'AUTO_OPTIMAL',
                        assignedMemberId: null,
                        paymentStatus: 'PAID',
                        paidAt: 2_000,
                        paymentNote: '',
                        deltaAdjustmentExpenseId: null,
                    },
                ];
            },
        });

        const aprilItem = obligationsRepo.monthlyObligations.find(
            (item) => item.yearMonth === '2026-04',
        );

        expect(aprilItem).toBeDefined();

        await po.openChangeAmountDialog(aprilItem!.id);
        await po.submitRateUpdateDialog('1050,00', 'CURRENT_AND_FUTURE_TEMPLATE');

        expect(
            obligationsRepo.monthlyObligations.find((item) => item.id === aprilItem!.id)
                ?.plannedAmountCents,
        ).toBe(105_000);
        expect(obligationsRepo.templates[0].defaultAmountCents).toBe(105_000);
        expect(
            obligationsRepo.monthlyObligations.find((item) => item.id === 'obl-mar')
                ?.plannedAmountCents,
        ).toBe(90_000);
    });

    it('updates only current month amount when choosing CURRENT_MONTH_ONLY', async () => {
        const { po, obligationsRepo } = await setup({
            seed: (repo) => {
                repo.templates = [
                    {
                        id: 'tpl-hoa',
                        createdAt: 1_000,
                        updatedAt: 1_000,
                        deletedAt: null,
                        name: 'Czynsz',
                        categoryId: 'cat-housing',
                        kind: 'FIXED_BILL',
                        defaultAmountCents: 90_000,
                        dueDayOfMonth: 10,
                        paymentDestinationId: 'dest-hoa',
                        payerAssignmentMode: 'AUTO_OPTIMAL',
                        pinnedMemberId: null,
                        billingCycle: 'MONTHLY',
                        variableStrategy: 'NONE',
                        isActive: true,
                        activeFromMonth: '2026-01',
                    },
                ];
            },
        });

        const aprilItem = obligationsRepo.monthlyObligations[0];

        await po.openChangeAmountDialog(aprilItem.id);
        await po.submitRateUpdateDialog('980,00', 'CURRENT_MONTH_ONLY');

        expect(obligationsRepo.monthlyObligations[0].plannedAmountCents).toBe(98_000);
        expect(obligationsRepo.templates[0].defaultAmountCents).toBe(90_000);
    });

    it('activates a skipped bimonthly invoice with one click', async () => {
        const { po, obligationsRepo } = await setup({
            seed: (repo) => {
                repo.templates = [
                    {
                        id: 'tpl-elec',
                        createdAt: 1_000,
                        updatedAt: 1_000,
                        deletedAt: null,
                        name: 'Prąd PGE',
                        categoryId: 'cat-utilities',
                        kind: 'VARIABLE_BILL',
                        defaultAmountCents: 38_000,
                        dueDayOfMonth: 20,
                        paymentDestinationId: 'dest-hoa',
                        payerAssignmentMode: 'AUTO_OPTIMAL',
                        pinnedMemberId: null,
                        billingCycle: 'BIMONTHLY',
                        variableStrategy: 'INVOICE_ONLY',
                        isActive: true,
                        activeFromMonth: '2026-03',
                    },
                ];
            },
        });

        const skippedItem = obligationsRepo.monthlyObligations[0];

        expect(skippedItem.amountStatus).toBe('SKIPPED_CYCLE');

        await po.activateSkippedObligation(skippedItem.id);

        expect(obligationsRepo.monthlyObligations[0].amountStatus).toBe('ESTIMATED');
        expect(obligationsRepo.monthlyObligations[0].plannedAmountCents).toBe(38_000);
    });

    it('deletes a template from the Szablony tab', async () => {
        const { po, obligationsRepo } = await setup({
            seed: (repo) => {
                repo.templates = [
                    {
                        id: 'tpl-net',
                        createdAt: 1_000,
                        updatedAt: 1_000,
                        deletedAt: null,
                        name: 'Internet',
                        categoryId: 'cat-utilities',
                        kind: 'FIXED_BILL',
                        defaultAmountCents: 7_900,
                        dueDayOfMonth: 15,
                        paymentDestinationId: 'dest-hoa',
                        payerAssignmentMode: 'AUTO_OPTIMAL',
                        pinnedMemberId: null,
                        billingCycle: 'MONTHLY',
                        variableStrategy: 'NONE',
                        isActive: true,
                        activeFromMonth: '2026-01',
                    },
                ];
            },
        });

        await po.openTab('Szablony');
        await po.openDeleteTemplateDialog('tpl-net');
        await po.confirmDeleteTemplate();

        expect(obligationsRepo.templates[0].deletedAt).not.toBeNull();
    });
});
