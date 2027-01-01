import { MoneyCents } from '@finances-app/shared/util-money/money.types';

export type ObligationKind = 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL';

export type ObligationPayerMode = 'AUTO' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT';

export type ObligationAmountStatus = 'ESTIMATED' | 'CONFIRMED' | 'SKIPPED_CYCLE';

export interface AllocationObligationItem {
    id: string;
    name: string;
    kind: ObligationKind;
    payerMode: ObligationPayerMode;
    assignedMemberId: string | null;
    plannedAmountCents: MoneyCents;
    actualAmountCents: MoneyCents | null;
    amountStatus: ObligationAmountStatus;
}

export interface AllocationInput {
    member1Id: string;
    member2Id: string;
    weights: readonly [number, number];
    obligations: readonly AllocationObligationItem[];
}

export interface AllocatedBill {
    obligationId: string;
    name: string;
    effectiveAmountCents: MoneyCents;
    isPinned: boolean;
    isEstimated: boolean;
    isSkipped: boolean;
    payerMode: ObligationPayerMode;
}

export interface BalancingTransfer {
    fromMemberId: string;
    toMemberId: string;
    amountCents: MoneyCents;
}

export interface AllocationPlan {
    totalCostCents: MoneyCents;
    jointPoolTotalCents: MoneyCents;
    member1TargetCents: MoneyCents;
    member2TargetCents: MoneyCents;
    member1DirectCents: MoneyCents;
    member2DirectCents: MoneyCents;
    member1JointDepositCents: MoneyCents;
    member2JointDepositCents: MoneyCents;
    member1Bills: readonly AllocatedBill[];
    member2Bills: readonly AllocatedBill[];
    jointBills: readonly AllocatedBill[];
    balancingTransfer: BalancingTransfer | null;
    usedGreedyFallback: boolean;
}
