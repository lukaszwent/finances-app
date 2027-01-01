import { describe, expect, it } from 'vitest';
import { AllocationObligationItem, AllocationPlan } from '../allocation.types';
import { allocateMonthlyObligations } from './allocate-monthly-obligations';

const MEMBER_1_ID = 'member-jan';
const MEMBER_2_ID = 'member-ania';

function makeObligation(
    overrides: Partial<AllocationObligationItem> &
        Pick<AllocationObligationItem, 'id' | 'name' | 'plannedAmountCents'>,
): AllocationObligationItem {
    return {
        kind: 'FIXED_BILL',
        payerMode: 'AUTO',
        assignedMemberId: null,
        actualAmountCents: null,
        amountStatus: 'CONFIRMED',
        ...overrides,
    };
}

function getNetContributions(plan: AllocationPlan): [number, number] {
    let transferToMember1 = 0;

    if (plan.balancingTransfer) {
        transferToMember1 =
            plan.balancingTransfer.toMemberId === MEMBER_1_ID
                ? plan.balancingTransfer.amountCents
                : -plan.balancingTransfer.amountCents;
    }

    const net1 = plan.member1DirectCents + plan.member1JointDepositCents - transferToMember1;
    const net2 = plan.member2DirectCents + plan.member2JointDepositCents + transferToMember1;

    return [net1, net2];
}

function expectExactInvariants(plan: AllocationPlan): void {
    const [net1, net2] = getNetContributions(plan);

    expect(plan.member1TargetCents + plan.member2TargetCents).toBe(plan.totalCostCents);
    expect(plan.member1DirectCents + plan.member2DirectCents + plan.jointPoolTotalCents).toBe(
        plan.totalCostCents,
    );
    expect(plan.member1JointDepositCents + plan.member2JointDepositCents).toBe(
        plan.jointPoolTotalCents,
    );
    expect(net1).toBe(plan.member1TargetCents);
    expect(net2).toBe(plan.member2TargetCents);
    expect(net1 + net2).toBe(plan.totalCostCents);
}

describe('allocateMonthlyObligations', () => {
    it('returns an empty zeroed plan when there are no obligations', () => {
        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [9000, 6000],
            obligations: [],
        });

        expect(plan).toEqual({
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
        });
    });

    it('solves the reference household budget with zero balancing transfer', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({
                id: 'mortgage',
                name: 'Kredyt hipoteczny',
                plannedAmountCents: 350000,
                payerMode: 'PINNED_MEMBER',
                assignedMemberId: MEMBER_1_ID,
            }),
            makeObligation({
                id: 'insurance',
                name: 'Ubezpieczenie',
                plannedAmountCents: 20000,
            }),
            makeObligation({
                id: 'hoa',
                name: 'Czynsz',
                plannedAmountCents: 80000,
            }),
            makeObligation({
                id: 'electricity',
                name: 'Prąd',
                kind: 'VARIABLE_BILL',
                plannedAmountCents: 25000,
                actualAmountCents: 30000,
                amountStatus: 'CONFIRMED',
            }),
            makeObligation({
                id: 'groceries',
                name: 'Zakupy wspólne',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 220000,
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [9000, 6000],
            obligations,
        });

        expect(plan.totalCostCents).toBe(700000);
        expect(plan.jointPoolTotalCents).toBe(220000);
        expect(plan.member1TargetCents).toBe(420000);
        expect(plan.member2TargetCents).toBe(280000);
        expect(plan.member1DirectCents).toBe(350000);
        expect(plan.member2DirectCents).toBe(130000);
        expect(plan.member1JointDepositCents).toBe(70000);
        expect(plan.member2JointDepositCents).toBe(150000);
        expect(plan.balancingTransfer).toBeNull();
        expect(plan.usedGreedyFallback).toBe(false);
        expect(plan.member1Bills.map((bill) => bill.obligationId)).toEqual(['mortgage']);
        expect(plan.member2Bills.map((bill) => bill.obligationId)).toEqual([
            'insurance',
            'hoa',
            'electricity',
        ]);
        expect(plan.jointBills.map((bill) => bill.obligationId)).toEqual(['groceries']);
        expect(plan.member1Bills[0].isPinned).toBe(true);
        expectExactInvariants(plan);
    });

    it('creates a balancing transfer from member 2 to member 1 when member 1 is overloaded', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({
                id: 'mortgage',
                name: 'Kredyt hipoteczny',
                plannedAmountCents: 450000,
                payerMode: 'PINNED_MEMBER',
                assignedMemberId: MEMBER_1_ID,
            }),
            makeObligation({
                id: 'hoa',
                name: 'Czynsz',
                plannedAmountCents: 80000,
            }),
            makeObligation({
                id: 'groceries',
                name: 'Konto wspólne',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 170000,
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [9000, 6000],
            obligations,
        });

        expect(plan.member1TargetCents).toBe(420000);
        expect(plan.member2TargetCents).toBe(280000);
        expect(plan.member1DirectCents).toBe(450000);
        expect(plan.member2DirectCents).toBe(80000);
        expect(plan.member1JointDepositCents).toBe(0);
        expect(plan.member2JointDepositCents).toBe(170000);
        expect(plan.balancingTransfer).toEqual({
            fromMemberId: MEMBER_2_ID,
            toMemberId: MEMBER_1_ID,
            amountCents: 30000,
        });
        expectExactInvariants(plan);
    });

    it('creates a balancing transfer from member 1 to member 2 when member 2 is overloaded', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({
                id: 'lease',
                name: 'Leasing',
                plannedAmountCents: 320000,
                payerMode: 'PINNED_MEMBER',
                assignedMemberId: MEMBER_2_ID,
            }),
            makeObligation({
                id: 'hoa',
                name: 'Czynsz',
                plannedAmountCents: 80000,
            }),
            makeObligation({
                id: 'groceries',
                name: 'Konto wspólne',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 300000,
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [9000, 6000],
            obligations,
        });

        expect(plan.member1TargetCents).toBe(420000);
        expect(plan.member2TargetCents).toBe(280000);
        expect(plan.member1JointDepositCents).toBe(300000);
        expect(plan.member2JointDepositCents).toBe(0);
        expect(plan.balancingTransfer).toEqual({
            fromMemberId: MEMBER_1_ID,
            toMemberId: MEMBER_2_ID,
            amountCents: 40000,
        });
        expectExactInvariants(plan);
    });

    it('handles households without a joint account via direct balancing transfer', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({
                id: 'mortgage',
                name: 'Kredyt hipoteczny',
                plannedAmountCents: 450000,
                payerMode: 'PINNED_MEMBER',
                assignedMemberId: MEMBER_1_ID,
            }),
            makeObligation({
                id: 'utilities',
                name: 'Opłaty',
                plannedAmountCents: 250000,
                payerMode: 'PINNED_MEMBER',
                assignedMemberId: MEMBER_2_ID,
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [60, 40],
            obligations,
        });

        expect(plan.jointPoolTotalCents).toBe(0);
        expect(plan.member1JointDepositCents).toBe(0);
        expect(plan.member2JointDepositCents).toBe(0);
        expect(plan.balancingTransfer).toEqual({
            fromMemberId: MEMBER_2_ID,
            toMemberId: MEMBER_1_ID,
            amountCents: 30000,
        });
        expectExactInvariants(plan);
    });

    it('preserves exact cent sums for odd-cent amounts', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({ id: 'b1', name: 'Rachunek 1', plannedAmountCents: 1 }),
            makeObligation({ id: 'b2', name: 'Rachunek 2', plannedAmountCents: 101 }),
            makeObligation({ id: 'b3', name: 'Rachunek 3', plannedAmountCents: 333 }),
            makeObligation({
                id: 'pool',
                name: 'Pula',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 555,
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [50, 50],
            obligations,
        });

        expect(plan.totalCostCents).toBe(990);
        expectExactInvariants(plan);
    });

    it('includes SKIPPED_CYCLE bills with 0 effective cents and marks them skipped', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({
                id: 'elec',
                name: 'Prąd',
                kind: 'VARIABLE_BILL',
                plannedAmountCents: 35000,
                actualAmountCents: 35000,
                amountStatus: 'SKIPPED_CYCLE',
            }),
            makeObligation({
                id: 'joint-skip',
                name: 'Rezerwa',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 20000,
                amountStatus: 'SKIPPED_CYCLE',
            }),
            makeObligation({
                id: 'internet',
                name: 'Internet',
                plannedAmountCents: 10000,
                amountStatus: 'ESTIMATED',
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [50, 50],
            obligations,
        });

        const allAssignedBills = [...plan.member1Bills, ...plan.member2Bills];
        const skippedDirect = allAssignedBills.find((bill) => bill.obligationId === 'elec');
        const estimatedDirect = allAssignedBills.find((bill) => bill.obligationId === 'internet');

        expect(plan.totalCostCents).toBe(10000);
        expect(plan.jointPoolTotalCents).toBe(0);
        expect(skippedDirect?.isSkipped).toBe(true);
        expect(skippedDirect?.effectiveAmountCents).toBe(0);
        expect(estimatedDirect?.isEstimated).toBe(true);
        expect(plan.jointBills[0]).toMatchObject({
            obligationId: 'joint-skip',
            effectiveAmountCents: 0,
            isSkipped: true,
        });
        expectExactInvariants(plan);
    });

    it('treats PINNED_MEMBER with an unknown assignedMemberId safely as AUTO', () => {
        const obligations: AllocationObligationItem[] = [
            makeObligation({
                id: 'orphan',
                name: 'Rachunek',
                plannedAmountCents: 10000,
                payerMode: 'PINNED_MEMBER',
                assignedMemberId: 'unknown-member',
            }),
        ];

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [60, 40],
            obligations,
        });

        const assigned = [...plan.member1Bills, ...plan.member2Bills];

        expect(assigned).toHaveLength(1);
        expect(assigned[0].isPinned).toBe(false);
        expectExactInvariants(plan);
    });

    it('uses the greedy fallback when there are more than 18 AUTO bills and preserves exact cent sums', () => {
        const obligations: AllocationObligationItem[] = Array.from({ length: 20 }, (_, idx) =>
            makeObligation({
                id: `auto-${idx + 1}`,
                name: `Rachunek ${idx + 1}`,
                plannedAmountCents: (idx + 1) * 1001,
            }),
        );

        obligations.push(
            makeObligation({
                id: 'pool',
                name: 'Zakupy',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 100000,
            }),
        );

        const plan = allocateMonthlyObligations({
            member1Id: MEMBER_1_ID,
            member2Id: MEMBER_2_ID,
            weights: [60, 40],
            obligations,
        });

        expect(plan.usedGreedyFallback).toBe(true);
        expect(plan.member1Bills.length + plan.member2Bills.length).toBe(20);
        expectExactInvariants(plan);
    });
});
