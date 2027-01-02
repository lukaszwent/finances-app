import { MoneyCents } from '@finances-app/shared/util-money/money.types';

export interface TransferSummaryMember {
    id: string;
    name: string;
}

export interface MemberSummaryLine {
    memberId: string;
    name: string;
    billNamesLabel: string;
    depositCents: MoneyCents;
}

export interface TransferSummaryLine {
    fromMemberId: string;
    fromName: string;
    toMemberId: string;
    toName: string;
    amountCents: MoneyCents;
}

export type TransferSummaryState =
    | { kind: 'empty' }
    | { kind: 'skipped' }
    | {
          kind: 'plan';
          members: readonly MemberSummaryLine[];
          transfers: readonly TransferSummaryLine[];
      };
