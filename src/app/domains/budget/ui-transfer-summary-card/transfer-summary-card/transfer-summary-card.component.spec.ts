import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it } from 'vitest';
import { AllocationPlan } from '../../util-allocation/allocation.types';
import { TransferSummaryCardComponent } from './transfer-summary-card.component';

const EMPTY_PLAN: AllocationPlan = {
    totalCostCents: 0,
    jointPoolTotalCents: 0,
    member1TargetCents: 0,
    member2TargetCents: 0,
    member1DirectCents: 0,
    member2DirectCents: 0,
    member1JointDepositCents: 0,
    member2JointDepositCents: 0,
    member1Bills: [],
    member2Bills: [],
    jointBills: [],
    balancingTransfer: null,
    usedGreedyFallback: false,
};

const STANDARD_PLAN: AllocationPlan = {
    totalCostCents: 700000,
    jointPoolTotalCents: 220000,
    member1TargetCents: 420000,
    member2TargetCents: 280000,
    member1DirectCents: 350000,
    member2DirectCents: 130000,
    member1JointDepositCents: 70000,
    member2JointDepositCents: 150000,
    member1Bills: [
        {
            obligationId: 'mortgage',
            name: 'Kredyt hipoteczny',
            effectiveAmountCents: 350000,
            isPinned: true,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'PINNED_MEMBER',
        },
    ],
    member2Bills: [
        {
            obligationId: 'insurance',
            name: 'Ubezpieczenie',
            effectiveAmountCents: 20000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'AUTO',
        },
        {
            obligationId: 'hoa',
            name: 'Czynsz',
            effectiveAmountCents: 80000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'AUTO',
        },
        {
            obligationId: 'electricity',
            name: 'Prąd',
            effectiveAmountCents: 30000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'AUTO',
        },
    ],
    jointBills: [
        {
            obligationId: 'groceries',
            name: 'Zakupy wspólne',
            effectiveAmountCents: 220000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'JOINT_ACCOUNT',
        },
    ],
    balancingTransfer: null,
    usedGreedyFallback: false,
};

const OVERLOAD_PLAN: AllocationPlan = {
    totalCostCents: 700000,
    jointPoolTotalCents: 170000,
    member1TargetCents: 420000,
    member2TargetCents: 280000,
    member1DirectCents: 450000,
    member2DirectCents: 80000,
    member1JointDepositCents: 0,
    member2JointDepositCents: 170000,
    member1Bills: [
        {
            obligationId: 'mortgage',
            name: 'Kredyt hipoteczny',
            effectiveAmountCents: 450000,
            isPinned: true,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'PINNED_MEMBER',
        },
    ],
    member2Bills: [
        {
            obligationId: 'hoa',
            name: 'Czynsz',
            effectiveAmountCents: 80000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'AUTO',
        },
    ],
    jointBills: [
        {
            obligationId: 'groceries',
            name: 'Zakupy wspólne',
            effectiveAmountCents: 170000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'JOINT_ACCOUNT',
        },
    ],
    balancingTransfer: {
        fromMemberId: 'member-2',
        toMemberId: 'member-1',
        amountCents: 30000,
    },
    usedGreedyFallback: false,
};

describe('TransferSummaryCardComponent', () => {
    async function setup(
        plan: AllocationPlan,
    ): Promise<ComponentFixture<TransferSummaryCardComponent>> {
        const fixture = TestBed.createComponent(TransferSummaryCardComponent);

        fixture.componentRef.setInput('plan', plan);
        fixture.componentRef.setInput('member1Name', 'Jan');
        fixture.componentRef.setInput('member2Name', 'Ania');
        await fixture.whenStable();

        return fixture;
    }

    it('renders empty state when there are no obligations', async () => {
        const fixture = await setup(EMPTY_PLAN);
        const text = normalizeWhitespace((fixture.nativeElement as HTMLElement).textContent ?? '');

        expect(text).toContain('Brak zobowiązań do podziału w tym miesiącu.');
        expect(
            (fixture.nativeElement as HTMLElement).querySelector(
                '[data-testid="summary-balancing-transfer"]',
            ),
        ).toBeNull();
    });

    it('renders skipped state when all obligations are skipped', async () => {
        const skippedPlan: AllocationPlan = {
            ...EMPTY_PLAN,
            member1Bills: [
                {
                    obligationId: 'elec',
                    name: 'Prąd',
                    effectiveAmountCents: 0,
                    isPinned: false,
                    isEstimated: false,
                    isSkipped: true,
                    payerMode: 'AUTO',
                },
            ],
        };
        const fixture = await setup(skippedPlan);
        const text = normalizeWhitespace((fixture.nativeElement as HTMLElement).textContent ?? '');

        expect(text).toContain('Wszystkie zobowiązania w tym miesiącu są pominięte (0,00 zł).');
    });

    it('summarizes each partner bills and joint account deposit for the standard case', async () => {
        const fixture = await setup(STANDARD_PLAN);
        const el = fixture.nativeElement as HTMLElement;
        const text = normalizeWhitespace(el.textContent ?? '').replace(/\s+/g, ' ');

        expect(text).toContain(
            'Jan płaci: Kredyt hipoteczny i przelewa 700,00 zł na konto wspólne.',
        );
        expect(text).toContain(
            'Ania płaci: Ubezpieczenie, Czynsz i Prąd i przelewa 1500,00 zł na konto wspólne.',
        );
        expect(el.querySelector('[data-testid="summary-balancing-transfer"]')).toBeNull();
    });

    it('highlights the balancing transfer when one partner is overloaded', async () => {
        const fixture = await setup(OVERLOAD_PLAN);
        const el = fixture.nativeElement as HTMLElement;
        const transfer = queryRequired<HTMLElement>(
            el,
            '[data-testid="summary-balancing-transfer"]',
        );
        const text = normalizeWhitespace(el.textContent ?? '').replace(/\s+/g, ' ');

        expect(text).toContain('Jan płaci: Kredyt hipoteczny.');
        expect(text).toContain('Ania płaci: Czynsz i przelewa 1700,00 zł na konto wspólne.');
        expect(normalizeWhitespace(transfer.textContent ?? '').replace(/\s+/g, ' ')).toContain(
            'Przelew wyrównawczy: Ania przelewa 300,00 zł do Jan.',
        );
    });
});
