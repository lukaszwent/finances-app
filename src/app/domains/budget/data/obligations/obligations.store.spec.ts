import { TestBed } from '@angular/core/testing';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ObligationsRepository } from '../obligations.repository';
import { FakeObligationsRepository } from './obligations-repository.fake';
import { ObligationsStore } from './obligations.store';

describe('ObligationsStore', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    function setup(initialDate = '2026-04-10T10:00:00Z') {
        const repo = new FakeObligationsRepository();

        TestBed.configureTestingModule({
            providers: [
                { provide: ObligationsRepository, useValue: repo },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date(initialDate) },
            ],
        });

        const store = TestBed.inject(ObligationsStore);
        const activeMonthStore = TestBed.inject(ActiveMonthStore);

        return { store, activeMonthStore, repo };
    }

    it('materializes active templates idempotently when entering a month', async () => {
        const { store, repo } = setup();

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

        await store.reload();
        await store.reload();

        expect(store.state()).toEqual({ status: 'success' });
        expect(store.monthlyObligations()).toHaveLength(1);
        expect(repo.monthlyObligations).toHaveLength(1);
        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(90_000);
    });

    it('creates a template and immediately materializes it in the active month', async () => {
        const { store } = setup();

        await store.ensureLoaded();

        await store.saveTemplate({
            name: 'Prąd (PGE)',
            categoryId: 'cat-utilities',
            kind: 'VARIABLE_BILL',
            defaultAmountCents: 30_000,
            dueDayOfMonth: 25,
            paymentDestinationId: 'dest-pge',
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: null,
            billingCycle: 'BIMONTHLY',
            variableStrategy: 'INVOICE_ONLY',
            isActive: true,
            activeFromMonth: '2026-03',
        });

        expect(store.templates()).toHaveLength(1);
        expect(store.monthlyObligations()).toHaveLength(1);
        expect(store.monthlyObligations()[0].amountStatus).toBe('SKIPPED_CYCLE');
        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(0);
    });

    it('updates current month and template without altering historical months when scope is CURRENT_AND_FUTURE_TEMPLATE', async () => {
        const { store, repo } = setup('2026-04-10T10:00:00Z');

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
                dueDate: '2026-03-15',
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

        await store.reload();

        const aprilObligation = store.monthlyObligations()[0];

        await store.updateObligationAmount({
            obligationId: aprilObligation.id,
            amountCents: 110_000,
            scope: 'CURRENT_AND_FUTURE_TEMPLATE',
        });

        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(110_000);
        expect(store.monthlyObligations()[0].amountStatus).toBe('CONFIRMED');
        expect(store.templates()[0].defaultAmountCents).toBe(110_000);
        expect(
            repo.monthlyObligations.find((item) => item.id === 'obl-mar')?.plannedAmountCents,
        ).toBe(90_000);
    });

    it('updates only current month obligation when scope is CURRENT_MONTH_ONLY', async () => {
        const { store, repo } = setup('2026-04-10T10:00:00Z');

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

        await store.reload();

        await store.updateObligationAmount({
            obligationId: store.monthlyObligations()[0].id,
            amountCents: 95_000,
            scope: 'CURRENT_MONTH_ONLY',
        });

        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(95_000);
        expect(store.templates()[0].defaultAmountCents).toBe(90_000);
    });

    it('activates a skipped cycle obligation with template default amount as ESTIMATED', async () => {
        const { store } = setup('2026-04-10T10:00:00Z');

        await store.ensureLoaded();
        await store.saveTemplate({
            name: 'Prąd',
            categoryId: 'cat-utilities',
            kind: 'VARIABLE_BILL',
            defaultAmountCents: 45_000,
            dueDayOfMonth: 12,
            paymentDestinationId: 'dest-pge',
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: null,
            billingCycle: 'BIMONTHLY',
            variableStrategy: 'INVOICE_ONLY',
            isActive: true,
            activeFromMonth: '2026-03',
        });

        const skipped = store.monthlyObligations()[0];

        expect(skipped.amountStatus).toBe('SKIPPED_CYCLE');

        await store.activateSkippedObligation(skipped.id);

        expect(store.monthlyObligations()[0].amountStatus).toBe('ESTIMATED');
        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(45_000);
    });

    it('exposes error state when loading fails and recovers on reload', async () => {
        const { store, repo } = setup();

        repo.failNextLoadWith = new Error('Brak dostępu do bazy');
        await store.reload();

        expect(store.state()).toEqual({ status: 'error', message: 'Brak dostępu do bazy' });

        await store.reload();

        expect(store.state()).toEqual({ status: 'success' });
    });

    it('reacts to activeMonth changes and materializes missing templates using confirmed history', async () => {
        const { store, activeMonthStore, repo } = setup('2026-04-10T10:00:00Z');

        repo.templates = [
            {
                id: 'tpl-elec',
                createdAt: 1_000,
                updatedAt: 1_000,
                deletedAt: null,
                name: 'Prąd',
                categoryId: 'cat-utilities',
                kind: 'VARIABLE_BILL',
                defaultAmountCents: 20_000,
                dueDayOfMonth: 10,
                paymentDestinationId: 'dest-pge',
                payerAssignmentMode: 'AUTO_OPTIMAL',
                pinnedMemberId: null,
                billingCycle: 'MONTHLY',
                variableStrategy: 'ESTIMATE_THEN_ACTUAL',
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
                templateId: 'tpl-elec',
                name: 'Prąd',
                categoryId: 'cat-utilities',
                kind: 'VARIABLE_BILL',
                dueDate: '2026-03-10',
                paymentDestinationId: 'dest-pge',
                plannedAmountCents: 36_000,
                actualAmountCents: 36_000,
                amountStatus: 'CONFIRMED',
                payerMode: 'AUTO_OPTIMAL',
                assignedMemberId: null,
                paymentStatus: 'PAID',
                paidAt: 2_000,
                paymentNote: '',
                deltaAdjustmentExpenseId: null,
            },
            {
                id: 'obl-feb',
                createdAt: 1_000,
                updatedAt: 1_000,
                deletedAt: null,
                yearMonth: '2026-02',
                templateId: 'tpl-elec',
                name: 'Prąd',
                categoryId: 'cat-utilities',
                kind: 'VARIABLE_BILL',
                dueDate: '2026-02-10',
                paymentDestinationId: 'dest-pge',
                plannedAmountCents: 44_000,
                actualAmountCents: 44_000,
                amountStatus: 'CONFIRMED',
                payerMode: 'AUTO_OPTIMAL',
                assignedMemberId: null,
                paymentStatus: 'PAID',
                paidAt: 2_000,
                paymentNote: '',
                deltaAdjustmentExpenseId: null,
            },
        ];

        await store.reload();
        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(40_000);
        expect(store.monthlyObligations()[0].amountStatus).toBe('ESTIMATED');

        activeMonthStore.nextMonth();
        TestBed.tick();
        await Promise.resolve();
        await Promise.resolve();
        await store.ensureLoaded();

        expect(store.activeMonth()).toBe('2026-05');
        expect(store.monthlyObligations()[0].yearMonth).toBe('2026-05');
        expect(store.monthlyObligations()[0].plannedAmountCents).toBe(40_000);
    });
});
