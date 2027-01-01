import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { AllocatedBill } from '../util-allocation/allocation.types';

export interface MemberBoardTransferNotice {
    kind: 'outgoing' | 'incoming';
    counterpartName: string;
    amountCents: MoneyCents;
}

export interface MemberBoardColumn {
    testId: string;
    memberId: string;
    memberName: string;
    memberColor: string;
    partnerId: string;
    partnerName: string;
    sharePercentLabel: string;
    bills: readonly AllocatedBill[];
    jointDepositCents: MoneyCents;
    targetCents: MoneyCents;
    transferNotice: MemberBoardTransferNotice | null;
}

export interface PinToMemberEvent {
    obligationId: string;
    memberId: string;
}
