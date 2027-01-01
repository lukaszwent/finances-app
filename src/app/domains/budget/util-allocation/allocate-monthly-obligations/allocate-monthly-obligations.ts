import { allocateByWeights } from '@finances-app/shared/util-money/allocate-by-weights/allocate-by-weights';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import {
    AllocatedBill,
    AllocationInput,
    AllocationObligationItem,
    AllocationPlan,
    BalancingTransfer,
} from '../allocation.types';

const MAX_EXACT_AUTO_ITEMS = 18;

interface AutoAssignmentResult {
    member1Bills: AllocatedBill[];
    member2Bills: AllocatedBill[];
    member1AutoCents: MoneyCents;
    member2AutoCents: MoneyCents;
    usedGreedyFallback: boolean;
}

function normalizeZero(cents: MoneyCents): MoneyCents {
    return cents === 0 ? 0 : cents;
}

function toAllocatedBill(item: AllocationObligationItem, isPinned: boolean): AllocatedBill {
    const isSkipped = item.amountStatus === 'SKIPPED_CYCLE';
    const rawAmount = isSkipped ? 0 : (item.actualAmountCents ?? item.plannedAmountCents);

    return {
        obligationId: item.id,
        name: item.name,
        effectiveAmountCents: normalizeZero(rawAmount),
        isPinned,
        isEstimated: item.amountStatus === 'ESTIMATED',
        isSkipped,
        payerMode: item.payerMode,
    };
}

function assignAutoExact(
    autoBills: readonly AllocatedBill[],
    pinned1Cents: MoneyCents,
    pinned2Cents: MoneyCents,
    autoTotalCents: MoneyCents,
    target1Cents: MoneyCents,
    target2Cents: MoneyCents,
): AutoAssignmentResult {
    const count = autoBills.length;
    const totalMasks = 1 << count;
    let bestMask = 0;
    let bestOvershoot = Number.POSITIVE_INFINITY;
    let bestBufferDiff = Number.POSITIVE_INFINITY;
    let bestAuto1Cents = 0;

    for (let mask = 0; mask < totalMasks; mask++) {
        let auto1Cents = 0;

        for (let i = 0; i < count; i++) {
            if ((mask & (1 << i)) !== 0) {
                auto1Cents += autoBills[i].effectiveAmountCents;
            }
        }

        const auto2Cents = autoTotalCents - auto1Cents;
        const direct1Cents = pinned1Cents + auto1Cents;
        const direct2Cents = pinned2Cents + auto2Cents;
        const overshoot =
            Math.max(0, direct1Cents - target1Cents) + Math.max(0, direct2Cents - target2Cents);
        const bufferDiff = Math.abs(target1Cents - direct1Cents - (target2Cents - direct2Cents));

        if (
            overshoot < bestOvershoot ||
            (overshoot === bestOvershoot && bufferDiff < bestBufferDiff)
        ) {
            bestOvershoot = overshoot;
            bestBufferDiff = bufferDiff;
            bestMask = mask;
            bestAuto1Cents = auto1Cents;
        }
    }

    const member1Bills: AllocatedBill[] = [];
    const member2Bills: AllocatedBill[] = [];

    for (let i = 0; i < count; i++) {
        if ((bestMask & (1 << i)) !== 0) {
            member1Bills.push(autoBills[i]);
        } else {
            member2Bills.push(autoBills[i]);
        }
    }

    return {
        member1Bills,
        member2Bills,
        member1AutoCents: normalizeZero(bestAuto1Cents),
        member2AutoCents: normalizeZero(autoTotalCents - bestAuto1Cents),
        usedGreedyFallback: false,
    };
}

function assignAutoGreedy(
    autoBills: readonly AllocatedBill[],
    pinned1Cents: MoneyCents,
    pinned2Cents: MoneyCents,
    target1Cents: MoneyCents,
    target2Cents: MoneyCents,
): AutoAssignmentResult {
    const indexed = autoBills.map((bill, index) => ({ bill, index }));

    indexed.sort((a, b) => {
        if (b.bill.effectiveAmountCents !== a.bill.effectiveAmountCents) {
            return b.bill.effectiveAmountCents - a.bill.effectiveAmountCents;
        }

        return a.index - b.index;
    });

    const assignedToMember1 = new Array<boolean>(autoBills.length).fill(false);
    let direct1Cents = pinned1Cents;
    let direct2Cents = pinned2Cents;

    for (const entry of indexed) {
        const headroom1 = target1Cents - direct1Cents;
        const headroom2 = target2Cents - direct2Cents;

        if (headroom1 >= headroom2) {
            assignedToMember1[entry.index] = true;
            direct1Cents += entry.bill.effectiveAmountCents;
        } else {
            direct2Cents += entry.bill.effectiveAmountCents;
        }
    }

    const member1Bills: AllocatedBill[] = [];
    const member2Bills: AllocatedBill[] = [];

    for (let i = 0; i < autoBills.length; i++) {
        if (assignedToMember1[i]) {
            member1Bills.push(autoBills[i]);
        } else {
            member2Bills.push(autoBills[i]);
        }
    }

    return {
        member1Bills,
        member2Bills,
        member1AutoCents: normalizeZero(direct1Cents - pinned1Cents),
        member2AutoCents: normalizeZero(direct2Cents - pinned2Cents),
        usedGreedyFallback: true,
    };
}

export function allocateMonthlyObligations(input: AllocationInput): AllocationPlan {
    const { member1Id, member2Id, weights, obligations } = input;
    const jointBills: AllocatedBill[] = [];
    const member1PinnedBills: AllocatedBill[] = [];
    const member2PinnedBills: AllocatedBill[] = [];
    const autoBills: AllocatedBill[] = [];
    let jointPoolTotalCents = 0;
    let pinned1Cents = 0;
    let pinned2Cents = 0;
    let autoTotalCents = 0;

    for (const item of obligations) {
        if (item.kind === 'JOINT_POOL' || item.payerMode === 'JOINT_ACCOUNT') {
            const bill = toAllocatedBill(item, false);

            jointBills.push(bill);
            jointPoolTotalCents += bill.effectiveAmountCents;
            continue;
        }

        if (item.payerMode === 'PINNED_MEMBER' && item.assignedMemberId === member1Id) {
            const bill = toAllocatedBill(item, true);

            member1PinnedBills.push(bill);
            pinned1Cents += bill.effectiveAmountCents;
            continue;
        }

        if (item.payerMode === 'PINNED_MEMBER' && item.assignedMemberId === member2Id) {
            const bill = toAllocatedBill(item, true);

            member2PinnedBills.push(bill);
            pinned2Cents += bill.effectiveAmountCents;
            continue;
        }

        const bill = toAllocatedBill(item, false);

        autoBills.push(bill);
        autoTotalCents += bill.effectiveAmountCents;
    }

    const totalCostCents = normalizeZero(
        jointPoolTotalCents + pinned1Cents + pinned2Cents + autoTotalCents,
    );
    const [member1TargetCents, member2TargetCents] = allocateByWeights(totalCostCents, weights);
    const autoResult =
        autoBills.length > MAX_EXACT_AUTO_ITEMS
            ? assignAutoGreedy(
                  autoBills,
                  pinned1Cents,
                  pinned2Cents,
                  member1TargetCents,
                  member2TargetCents,
              )
            : assignAutoExact(
                  autoBills,
                  pinned1Cents,
                  pinned2Cents,
                  autoTotalCents,
                  member1TargetCents,
                  member2TargetCents,
              );
    const member1DirectCents = normalizeZero(pinned1Cents + autoResult.member1AutoCents);
    const member2DirectCents = normalizeZero(pinned2Cents + autoResult.member2AutoCents);
    let member1JointDepositCents: MoneyCents;
    let member2JointDepositCents: MoneyCents;
    let balancingTransfer: BalancingTransfer | null = null;

    if (member1DirectCents > member1TargetCents) {
        member1JointDepositCents = 0;
        member2JointDepositCents = normalizeZero(jointPoolTotalCents);
        balancingTransfer = {
            fromMemberId: member2Id,
            toMemberId: member1Id,
            amountCents: member1DirectCents - member1TargetCents,
        };
    } else if (member2DirectCents > member2TargetCents) {
        member1JointDepositCents = normalizeZero(jointPoolTotalCents);
        member2JointDepositCents = 0;
        balancingTransfer = {
            fromMemberId: member1Id,
            toMemberId: member2Id,
            amountCents: member2DirectCents - member2TargetCents,
        };
    } else {
        member1JointDepositCents = normalizeZero(member1TargetCents - member1DirectCents);
        member2JointDepositCents = normalizeZero(member2TargetCents - member2DirectCents);
    }

    return {
        totalCostCents,
        jointPoolTotalCents: normalizeZero(jointPoolTotalCents),
        member1TargetCents,
        member2TargetCents,
        member1DirectCents,
        member2DirectCents,
        member1JointDepositCents,
        member2JointDepositCents,
        member1Bills: [...member1PinnedBills, ...autoResult.member1Bills],
        member2Bills: [...member2PinnedBills, ...autoResult.member2Bills],
        jointBills,
        balancingTransfer,
        usedGreedyFallback: autoResult.usedGreedyFallback,
    };
}
