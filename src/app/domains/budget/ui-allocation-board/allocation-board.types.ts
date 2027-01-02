import { MoneyCents } from '@finances-app/shared/util-money/money.types';

export interface AllocationBoardMemberRef {
    id: string;
    name: string;
}

export interface AllocationBoardMember extends AllocationBoardMemberRef {
    colorHex: string;
    shareBasisPoints: number;
}

export interface MemberBoardTransferNotice {
    kind: 'outgoing' | 'incoming';
    counterpartId: string;
    counterpartName: string;
    amountCents: MoneyCents;
}

export interface JointMemberDeposit {
    memberId: string;
    memberName: string;
    amountCents: MoneyCents;
}

export interface PinToMemberEvent {
    obligationId: string;
    memberId: string;
}
