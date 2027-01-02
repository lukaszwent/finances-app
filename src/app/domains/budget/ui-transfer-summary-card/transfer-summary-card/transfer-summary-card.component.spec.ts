import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it } from 'vitest';
import { AllocationPlan } from '../../util-allocation/allocation.types';
import { TransferSummaryMember } from '../transfer-summary-card.types';
import { TransferSummaryCardComponent } from './transfer-summary-card.component';

const TWO_MEMBERS: readonly TransferSummaryMember[] = [
    { id: 'member-1', name: 'Jan' },
    { id: 'member-2', name: 'Ania' },
];

const THREE_MEMBERS: readonly TransferSummaryMember[] = [
    { id: 'member-1', name: 'Jan' },
    { id: 'member-2', name: 'Ania' },
    { id: 'member-3', name: 'Ola' },
];

const EMPTY_PLAN: AllocationPlan = {
    totalCostCents: 0,
    jointPoolTotalCents: 0,
    memberAllocations: [
        {
            memberId: 'member-1',
            targetCents: 0,
            directCents: 0,
            jointDepositCents: 0,
            bills: [],
        },
        {
            memberId: 'member-2',
            targetCents: 0,
            directCents: 0,
            jointDepositCents: 0,
            bills: [],
        },
    ],
    jointBills: [],
    balancingTransfers: [],
    usedGreedyFallback: false,
};

const STANDARD_PLAN: AllocationPlan = {
    totalCostCents: 700000,
    jointPoolTotalCents: 220000,
    memberAllocations: [
        {
            memberId: 'member-1',
            targetCents: 420000,
            directCents: 350000,
            jointDepositCents: 70000,
            bills: [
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
        },
        {
            memberId: 'member-2',
            targetCents: 280000,
            directCents: 130000,
            jointDepositCents: 150000,
            bills: [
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
    balancingTransfers: [],
    usedGreedyFallback: false,
};

const OVERLOAD_PLAN: AllocationPlan = {
    totalCostCents: 700000,
    jointPoolTotalCents: 170000,
    memberAllocations: [
        {
            memberId: 'member-1',
            targetCents: 420000,
            directCents: 450000,
            jointDepositCents: 0,
            bills: [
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
        },
        {
            memberId: 'member-2',
            targetCents: 280000,
            directCents: 80000,
            jointDepositCents: 170000,
            bills: [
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
    balancingTransfers: [
        {
            fromMemberId: 'member-2',
            toMemberId: 'member-1',
            amountCents: 30000,
        },
    ],
    usedGreedyFallback: false,
};

const THREE_MEMBER_OVERLOAD_PLAN: AllocationPlan = {
    totalCostCents: 90000,
    jointPoolTotalCents: 0,
    memberAllocations: [
        {
            memberId: 'member-1',
            targetCents: 30000,
            directCents: 90000,
            jointDepositCents: 0,
            bills: [
                {
                    obligationId: 'rent',
                    name: 'Najem',
                    effectiveAmountCents: 90000,
                    isPinned: true,
                    isEstimated: false,
                    isSkipped: false,
                    payerMode: 'PINNED_MEMBER',
                },
            ],
        },
        {
            memberId: 'member-2',
            targetCents: 30000,
            directCents: 0,
            jointDepositCents: 0,
            bills: [],
        },
        {
            memberId: 'member-3',
            targetCents: 30000,
            directCents: 0,
            jointDepositCents: 0,
            bills: [],
        },
    ],
    jointBills: [],
    balancingTransfers: [
        { fromMemberId: 'member-2', toMemberId: 'member-1', amountCents: 30000 },
        { fromMemberId: 'member-3', toMemberId: 'member-1', amountCents: 30000 },
    ],
    usedGreedyFallback: false,
};

describe('TransferSummaryCardComponent', () => {
    async function setup(
        plan: AllocationPlan,
        members: readonly TransferSummaryMember[] = TWO_MEMBERS,
    ): Promise<ComponentFixture<TransferSummaryCardComponent>> {
        const fixture = TestBed.createComponent(TransferSummaryCardComponent);

        fixture.componentRef.setInput('plan', plan);
        fixture.componentRef.setInput('members', members);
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
            memberAllocations: [
                {
                    ...EMPTY_PLAN.memberAllocations[0],
                    bills: [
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
                },
                EMPTY_PLAN.memberAllocations[1],
            ],
        };
        const fixture = await setup(skippedPlan);
        const text = normalizeWhitespace((fixture.nativeElement as HTMLElement).textContent ?? '');

        expect(text).toContain('Wszystkie zobowiązania w tym miesiącu są pominięte (0,00 zł).');
    });

    it('summarizes each member bills and joint account deposit for the standard case', async () => {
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

    it('renders multiple balancing transfers for three-member households', async () => {
        const fixture = await setup(THREE_MEMBER_OVERLOAD_PLAN, THREE_MEMBERS);
        const el = fixture.nativeElement as HTMLElement;
        const transfers = Array.from(
            el.querySelectorAll<HTMLElement>('[data-testid="summary-balancing-transfer"]'),
        ).map((node) => normalizeWhitespace(node.textContent ?? '').replace(/\s+/g, ' '));

        expect(transfers).toHaveLength(2);
        expect(transfers[0]).toContain('Przelew wyrównawczy: Ania przelewa 300,00 zł do Jan.');
        expect(transfers[1]).toContain('Przelew wyrównawczy: Ola przelewa 300,00 zł do Jan.');
    });
});
