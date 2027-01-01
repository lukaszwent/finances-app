import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    createCategory,
    createMember,
    createPaymentDestination,
} from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonthlyObligation } from '../../data/monthly-obligation.model';
import { MonthlyObligationListComponent } from './monthly-obligation-list.component';

const ESTIMATED_ITEM: MonthlyObligation = {
    id: 'obl-est',
    createdAt: 1_000,
    updatedAt: 1_000,
    deletedAt: null,
    yearMonth: '2026-04',
    templateId: 'tpl-elec',
    name: 'Prąd',
    categoryId: 'cat-utilities',
    kind: 'VARIABLE_BILL',
    dueDate: '2026-04-20',
    paymentDestinationId: 'dest-pge',
    plannedAmountCents: 32_000,
    actualAmountCents: null,
    amountStatus: 'ESTIMATED',
    payerMode: 'AUTO_OPTIMAL',
    assignedMemberId: null,
    paymentStatus: 'PENDING',
    paidAt: null,
    paymentNote: '',
    deltaAdjustmentExpenseId: null,
};

const SKIPPED_ITEM: MonthlyObligation = {
    ...ESTIMATED_ITEM,
    id: 'obl-skip',
    name: 'Woda',
    plannedAmountCents: 0,
    amountStatus: 'SKIPPED_CYCLE',
};

describe('MonthlyObligationListComponent', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup(
        obligations: readonly MonthlyObligation[] = [ESTIMATED_ITEM, SKIPPED_ITEM],
    ): Promise<{
        fixture: ComponentFixture<MonthlyObligationListComponent>;
        changed: MonthlyObligation[];
        activated: MonthlyObligation[];
    }> {
        await TestBed.configureTestingModule({
            imports: [MonthlyObligationListComponent],
        }).compileComponents();

        const fixture = TestBed.createComponent(MonthlyObligationListComponent);
        const changed: MonthlyObligation[] = [];
        const activated: MonthlyObligation[] = [];

        fixture.componentInstance.changeAmountRequested.subscribe((item) => changed.push(item));
        fixture.componentInstance.activateSkippedRequested.subscribe((item) =>
            activated.push(item),
        );
        fixture.componentRef.setInput('obligations', obligations);
        fixture.componentRef.setInput('categories', [
            createCategory({ id: 'cat-utilities', name: 'Media' }),
        ]);
        fixture.componentRef.setInput('destinations', [
            createPaymentDestination({ id: 'dest-pge', name: 'PGE' }),
        ]);
        fixture.componentRef.setInput('members', [createMember({ id: 'm-1', name: 'Jan' })]);
        fixture.componentRef.setInput('yearMonth', '2026-04');
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        return { fixture, changed, activated };
    }

    it('renders estimated badge with tilde amount and emits changeAmountRequested', async () => {
        const { fixture, changed } = await setup([ESTIMATED_ITEM]);
        const row = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="monthly-row-obl-est"]',
        );
        const text = normalizeWhitespace(row.textContent ?? '');

        expect(text).toContain('Szacowane');
        expect(text).toContain('~320,00 zł');
        expect(text).toContain('2026-04-20');

        queryRequired<HTMLButtonElement>(
            row,
            'button[data-testid="change-amount-obl-est"]',
        ).click();

        expect(changed.map((item) => item.id)).toEqual(['obl-est']);
    });

    it('renders one-click activate button for skipped cycle obligations and emits activateSkippedRequested', async () => {
        const { fixture, activated } = await setup([SKIPPED_ITEM]);
        const row = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="monthly-row-obl-skip"]',
        );

        expect(row.textContent).toContain('Pominięty cykl');

        queryRequired<HTMLButtonElement>(
            row,
            'button[data-testid="activate-obligation-obl-skip"]',
        ).click();

        expect(activated.map((item) => item.id)).toEqual(['obl-skip']);
    });

    it('renders empty message when month has no obligations', async () => {
        const { fixture } = await setup([]);
        const empty = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="monthly-empty"]',
        );

        expect(empty.textContent).toContain('2026-04');
    });
});
