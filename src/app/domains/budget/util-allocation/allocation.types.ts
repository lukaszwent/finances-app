import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export type ObligationKind = 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL';
export type ObligationPayerMode = 'AUTO' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT';
export type ObligationAmountStatus = 'ESTIMATED' | 'CONFIRMED' | 'SKIPPED_CYCLE';

export interface AllocationMemberInput {
    memberId: string;
    weight: number;
}

export interface AllocationObligationItem {
    id: string;
    name: string;
    kind: ObligationKind;
    payerMode: ObligationPayerMode;
    assignedMemberId: Nullable<string>;
    plannedAmountCents: MoneyCents;
    actualAmountCents: Nullable<MoneyCents>;
    amountStatus: ObligationAmountStatus;
}

export interface AllocationInput {
    members: readonly AllocationMemberInput[];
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

export interface MemberAllocation {
    memberId: string;
    targetCents: MoneyCents;
    directCents: MoneyCents;
    jointDepositCents: MoneyCents;
    bills: readonly AllocatedBill[];
}

export interface BalancingTransfer {
    fromMemberId: string;
    toMemberId: string;
    amountCents: MoneyCents;
}

export interface AllocationPlan {
    totalCostCents: MoneyCents;
    jointPoolTotalCents: MoneyCents;
    memberAllocations: readonly MemberAllocation[];
    jointBills: readonly AllocatedBill[];
    balancingTransfers: readonly BalancingTransfer[];
    usedGreedyFallback: boolean;
}
