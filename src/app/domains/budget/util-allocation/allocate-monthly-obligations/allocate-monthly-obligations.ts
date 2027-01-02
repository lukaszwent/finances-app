import { allocateByWeights } from '@finances-app/shared/util-money/allocate-by-weights/allocate-by-weights';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import {
    AllocatedBill,
    AllocationInput,
    AllocationObligationItem,
    AllocationPlan,
    BalancingTransfer,
} from '../allocation.types';

const EXACT_SEARCH_STATE_LIMIT = 262_144;

interface ClassifiedBill {
    bill: AllocatedBill;
    amount: MoneyCents;
}

export function allocateMonthlyObligations(input: AllocationInput): AllocationPlan {
    const memberCount = input.members.length;
    const memberIndexById = new Map(input.members.map((member, index) => [member.memberId, index]));
    const jointBills: AllocatedBill[] = [];
    const memberBills: AllocatedBill[][] = input.members.map(() => []);
    const pinnedDirectCents = input.members.map(() => 0);
    const autoItems: ClassifiedBill[] = [];
    let jointPoolTotalCents = 0;
    let totalCostCents = 0;

    for (const obligation of input.obligations) {
        const effectiveAmount = resolveEffectiveAmount(obligation);
        const isSkipped = obligation.amountStatus === 'SKIPPED_CYCLE';
        const isEstimated = obligation.amountStatus === 'ESTIMATED';

        totalCostCents += effectiveAmount;

        if (obligation.kind === 'JOINT_POOL' || obligation.payerMode === 'JOINT_ACCOUNT') {
            jointPoolTotalCents += effectiveAmount;
            jointBills.push(
                toAllocatedBill(obligation, effectiveAmount, false, isEstimated, isSkipped),
            );
            continue;
        }

        const pinnedIndex =
            obligation.payerMode === 'PINNED_MEMBER' && obligation.assignedMemberId !== null
                ? memberIndexById.get(obligation.assignedMemberId)
                : undefined;

        if (pinnedIndex !== undefined) {
            pinnedDirectCents[pinnedIndex] += effectiveAmount;
            memberBills[pinnedIndex].push(
                toAllocatedBill(obligation, effectiveAmount, true, isEstimated, isSkipped),
            );
            continue;
        }

        if (memberCount === 0) {
            jointPoolTotalCents += effectiveAmount;
            jointBills.push(
                toAllocatedBill(obligation, effectiveAmount, false, isEstimated, isSkipped),
            );
            continue;
        }

        autoItems.push({
            bill: toAllocatedBill(obligation, effectiveAmount, false, isEstimated, isSkipped),
            amount: effectiveAmount,
        });
    }

    const targets = allocateByWeights(
        totalCostCents,
        input.members.map((member) => member.weight),
    );
    const directCents = [...pinnedDirectCents];
    const autoAssignments = assignAutoBills(autoItems, targets, directCents, memberCount);

    for (let i = 0; i < autoItems.length; i += 1) {
        const ownerIndex = autoAssignments.ownerIndexes[i];

        directCents[ownerIndex] += autoItems[i].amount;
        memberBills[ownerIndex].push(autoItems[i].bill);
    }

    const { jointDeposits, balancingTransfers } = settleMemberCashflows(
        input.members.map((member) => member.memberId),
        targets,
        directCents,
    );

    return {
        totalCostCents,
        jointPoolTotalCents,
        memberAllocations: input.members.map((member, index) => ({
            memberId: member.memberId,
            targetCents: targets[index],
            directCents: directCents[index],
            jointDepositCents: jointDeposits[index],
            bills: memberBills[index],
        })),
        jointBills,
        balancingTransfers,
        usedGreedyFallback: autoAssignments.usedGreedyFallback,
    };
}

function resolveEffectiveAmount(obligation: AllocationObligationItem): MoneyCents {
    if (obligation.amountStatus === 'SKIPPED_CYCLE') {
        return 0;
    }

    return obligation.actualAmountCents ?? obligation.plannedAmountCents;
}

function toAllocatedBill(
    obligation: AllocationObligationItem,
    effectiveAmountCents: MoneyCents,
    isPinned: boolean,
    isEstimated: boolean,
    isSkipped: boolean,
): AllocatedBill {
    return {
        obligationId: obligation.id,
        name: obligation.name,
        effectiveAmountCents,
        isPinned,
        isEstimated,
        isSkipped,
        payerMode: obligation.payerMode,
    };
}

function assignAutoBills(
    autoItems: readonly ClassifiedBill[],
    targets: readonly MoneyCents[],
    pinnedDirectCents: readonly MoneyCents[],
    memberCount: number,
): { ownerIndexes: number[]; usedGreedyFallback: boolean } {
    if (autoItems.length === 0 || memberCount === 0) {
        return { ownerIndexes: [], usedGreedyFallback: false };
    }

    if (memberCount === 1) {
        return {
            ownerIndexes: autoItems.map(() => 0),
            usedGreedyFallback: false,
        };
    }

    const canSearchExactly = Math.pow(memberCount, autoItems.length) <= EXACT_SEARCH_STATE_LIMIT;

    if (canSearchExactly) {
        return {
            ownerIndexes: findExactAssignment(autoItems, targets, pinnedDirectCents, memberCount),
            usedGreedyFallback: false,
        };
    }

    return {
        ownerIndexes: findGreedyAssignment(autoItems, targets, pinnedDirectCents),
        usedGreedyFallback: true,
    };
}

function findExactAssignment(
    autoItems: readonly ClassifiedBill[],
    targets: readonly MoneyCents[],
    pinnedDirectCents: readonly MoneyCents[],
    memberCount: number,
): number[] {
    const runningDirect = [...pinnedDirectCents];
    const currentOwners = new Array<number>(autoItems.length).fill(0);
    let bestOwners = new Array<number>(autoItems.length).fill(0);
    let bestOvershoot = Number.POSITIVE_INFINITY;
    let bestBufferSpread = Number.POSITIVE_INFINITY;

    const search = (itemIndex: number): void => {
        if (itemIndex === autoItems.length) {
            let overshoot = 0;
            let minBuffer = Number.POSITIVE_INFINITY;
            let maxBuffer = Number.NEGATIVE_INFINITY;

            for (let m = 0; m < memberCount; m += 1) {
                const diff = targets[m] - runningDirect[m];

                if (diff < 0) {
                    overshoot += -diff;
                }

                if (diff < minBuffer) {
                    minBuffer = diff;
                }

                if (diff > maxBuffer) {
                    maxBuffer = diff;
                }
            }

            const spread = maxBuffer - minBuffer;

            if (
                overshoot < bestOvershoot ||
                (overshoot === bestOvershoot && spread < bestBufferSpread)
            ) {
                bestOvershoot = overshoot;
                bestBufferSpread = spread;
                bestOwners = [...currentOwners];
            }

            return;
        }

        const amount = autoItems[itemIndex].amount;

        for (let m = 0; m < memberCount; m += 1) {
            currentOwners[itemIndex] = m;
            runningDirect[m] += amount;
            search(itemIndex + 1);
            runningDirect[m] -= amount;
        }
    };

    search(0);

    return bestOwners;
}

function findGreedyAssignment(
    autoItems: readonly ClassifiedBill[],
    targets: readonly MoneyCents[],
    pinnedDirectCents: readonly MoneyCents[],
): number[] {
    const runningDirect = [...pinnedDirectCents];
    const ownerIndexes = new Array<number>(autoItems.length).fill(0);
    const orderedIndexes = autoItems
        .map((item, index) => ({ index, amount: item.amount }))
        .sort((a, b) => b.amount - a.amount || a.index - b.index);

    for (const entry of orderedIndexes) {
        let bestMemberIndex = 0;
        let bestHeadroom = Number.NEGATIVE_INFINITY;

        for (let m = 0; m < targets.length; m += 1) {
            const headroom = targets[m] - runningDirect[m];

            if (headroom > bestHeadroom) {
                bestHeadroom = headroom;
                bestMemberIndex = m;
            }
        }

        ownerIndexes[entry.index] = bestMemberIndex;
        runningDirect[bestMemberIndex] += entry.amount;
    }

    return ownerIndexes;
}

function settleMemberCashflows(
    memberIds: readonly string[],
    targets: readonly MoneyCents[],
    directCents: readonly MoneyCents[],
): { jointDeposits: MoneyCents[]; balancingTransfers: BalancingTransfer[] } {
    const jointDeposits = memberIds.map(() => 0);
    const balancingTransfers: BalancingTransfer[] = [];
    const creditors: { memberId: string; remaining: MoneyCents }[] = [];
    const debtors: { index: number; memberId: string; remaining: MoneyCents }[] = [];

    for (let i = 0; i < memberIds.length; i += 1) {
        const balance = targets[i] - directCents[i];

        if (balance < 0) {
            creditors.push({ memberId: memberIds[i], remaining: -balance });
        } else if (balance > 0) {
            debtors.push({ index: i, memberId: memberIds[i], remaining: balance });
        }
    }

    let debtorIdx = 0;

    for (const creditor of creditors) {
        while (creditor.remaining > 0 && debtorIdx < debtors.length) {
            const debtor = debtors[debtorIdx];
            const transferAmount = Math.min(creditor.remaining, debtor.remaining);

            if (transferAmount > 0) {
                balancingTransfers.push({
                    fromMemberId: debtor.memberId,
                    toMemberId: creditor.memberId,
                    amountCents: transferAmount,
                });
                creditor.remaining -= transferAmount;
                debtor.remaining -= transferAmount;
            }

            if (debtor.remaining === 0) {
                debtorIdx += 1;
            }
        }
    }

    for (const debtor of debtors) {
        jointDeposits[debtor.index] = debtor.remaining;
    }

    return { jointDeposits, balancingTransfers };
}
