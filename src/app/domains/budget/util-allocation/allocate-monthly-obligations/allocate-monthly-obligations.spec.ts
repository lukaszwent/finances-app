import { describe, expect, it } from 'vitest';
import { AllocationObligationItem, AllocationPlan } from '../allocation.types';
import { allocateMonthlyObligations } from './allocate-monthly-obligations';

function makeBill(overrides: Partial<AllocationObligationItem> = {}): AllocationObligationItem {
    return {
        id: 'bill-1',
        name: 'Rachunek',
        kind: 'FIXED_BILL',
        payerMode: 'AUTO',
        assignedMemberId: null,
        plannedAmountCents: 100_000,
        actualAmountCents: null,
        amountStatus: 'CONFIRMED',
        ...overrides,
    };
}

function getNetContributionByMember(plan: AllocationPlan): Map<string, number> {
    const netByMember = new Map<string, number>();

    for (const allocation of plan.memberAllocations) {
        netByMember.set(allocation.memberId, allocation.directCents + allocation.jointDepositCents);
    }

    for (const transfer of plan.balancingTransfers) {
        netByMember.set(
            transfer.fromMemberId,
            (netByMember.get(transfer.fromMemberId) ?? 0) + transfer.amountCents,
        );
        netByMember.set(
            transfer.toMemberId,
            (netByMember.get(transfer.toMemberId) ?? 0) - transfer.amountCents,
        );
    }

    return netByMember;
}

describe('allocateMonthlyObligations', () => {
    it('returns zeroed plan for empty obligations', () => {
        const plan = allocateMonthlyObligations({
            members: [
                { memberId: 'jan', weight: 0.6 },
                { memberId: 'ania', weight: 0.4 },
            ],
            obligations: [],
        });

        expect(plan.totalCostCents).toBe(0);
        expect(plan.jointPoolTotalCents).toBe(0);
        expect(plan.balancingTransfers).toEqual([]);
        expect(plan.usedGreedyFallback).toBe(false);
    });

    it('solves the 2-member reference case with zero balancing transfers', () => {
        const plan = allocateMonthlyObligations({
            members: [
                { memberId: 'jan', weight: 0.6 },
                { memberId: 'ania', weight: 0.4 },
            ],
            obligations: [
                makeBill({ id: 'm', name: 'Kredyt', plannedAmountCents: 350_000 }),
                makeBill({ id: 'i', name: 'Ubezpieczenie', plannedAmountCents: 20_000 }),
                makeBill({ id: 'h', name: 'Czynsz', plannedAmountCents: 80_000 }),
                makeBill({
                    id: 'e',
                    name: 'Prąd',
                    kind: 'VARIABLE_BILL',
                    plannedAmountCents: 30_000,
                }),
                makeBill({
                    id: 'f',
                    name: 'Jedzenie',
                    kind: 'JOINT_POOL',
                    payerMode: 'JOINT_ACCOUNT',
                    plannedAmountCents: 220_000,
                }),
            ],
        });
        const net = getNetContributionByMember(plan);

        expect(plan.totalCostCents).toBe(700_000);
        expect(plan.jointPoolTotalCents).toBe(220_000);
        expect(plan.balancingTransfers).toEqual([]);
        expect(net.get('jan')).toBe(420_000);
        expect(net.get('ania')).toBe(280_000);
    });

    it('handles pinned member overload with balancing transfer', () => {
        const plan = allocateMonthlyObligations({
            members: [
                { memberId: 'jan', weight: 0.6 },
                { memberId: 'ania', weight: 0.4 },
            ],
            obligations: [
                makeBill({
                    id: 'm',
                    name: 'Kredyt',
                    payerMode: 'PINNED_MEMBER',
                    assignedMemberId: 'jan',
                    plannedAmountCents: 450_000,
                }),
                makeBill({ id: 'h', name: 'Czynsz', plannedAmountCents: 80_000 }),
                makeBill({
                    id: 'f',
                    name: 'Jedzenie',
                    kind: 'JOINT_POOL',
                    payerMode: 'JOINT_ACCOUNT',
                    plannedAmountCents: 170_000,
                }),
            ],
        });
        const net = getNetContributionByMember(plan);

        expect(plan.memberAllocations[0].jointDepositCents).toBe(0);
        expect(plan.memberAllocations[1].jointDepositCents).toBe(170_000);
        expect(plan.balancingTransfers).toEqual([
            { fromMemberId: 'ania', toMemberId: 'jan', amountCents: 30_000 },
        ]);
        expect(net.get('jan')).toBe(420_000);
        expect(net.get('ania')).toBe(280_000);
    });

    it('allocates obligations cleanly across 3 members with overload balancing transfers', () => {
        const plan = allocateMonthlyObligations({
            members: [
                { memberId: 'a', weight: 0.5 },
                { memberId: 'b', weight: 0.3 },
                { memberId: 'c', weight: 0.2 },
            ],
            obligations: [
                makeBill({
                    id: 'rent',
                    name: 'Kredyt',
                    payerMode: 'PINNED_MEMBER',
                    assignedMemberId: 'a',
                    plannedAmountCents: 600_000,
                }),
                makeBill({
                    id: 'food',
                    name: 'Jedzenie',
                    kind: 'JOINT_POOL',
                    payerMode: 'JOINT_ACCOUNT',
                    plannedAmountCents: 400_000,
                }),
            ],
        });
        const net = getNetContributionByMember(plan);
        const totalJointDeposits = plan.memberAllocations.reduce(
            (sum, allocation) => sum + allocation.jointDepositCents,
            0,
        );

        expect(totalJointDeposits).toBe(400_000);
        expect(net.get('a')).toBe(500_000);
        expect(net.get('b')).toBe(300_000);
        expect(net.get('c')).toBe(200_000);
    });

    it('retains SKIPPED_CYCLE bills with zero effective amount', () => {
        const plan = allocateMonthlyObligations({
            members: [
                { memberId: 'jan', weight: 0.5 },
                { memberId: 'ania', weight: 0.5 },
            ],
            obligations: [
                makeBill({
                    id: 'elec',
                    name: 'Prąd',
                    kind: 'VARIABLE_BILL',
                    plannedAmountCents: 30_000,
                    amountStatus: 'SKIPPED_CYCLE',
                }),
            ],
        });

        expect(plan.totalCostCents).toBe(0);
        expect(plan.memberAllocations.flatMap((allocation) => allocation.bills)[0]?.isSkipped).toBe(
            true,
        );
    });

    it('uses greedy fallback above state limit while preserving exact cent totals', () => {
        const obligations = Array.from({ length: 20 }, (_, i) =>
            makeBill({ id: `b-${i}`, name: `Bill ${i}`, plannedAmountCents: (i + 1) * 1_000 }),
        );
        const plan = allocateMonthlyObligations({
            members: [
                { memberId: 'jan', weight: 0.6 },
                { memberId: 'ania', weight: 0.4 },
            ],
            obligations,
        });
        const net = getNetContributionByMember(plan);

        expect(plan.usedGreedyFallback).toBe(true);
        expect((net.get('jan') ?? 0) + (net.get('ania') ?? 0)).toBe(plan.totalCostCents);
    });
});
