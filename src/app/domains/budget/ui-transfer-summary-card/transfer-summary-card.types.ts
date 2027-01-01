import { MoneyCents } from '@finances-app/shared/util-money/money.types';

export interface MemberSummaryLine {
    name: string;
    billNamesLabel: string;
    depositCents: MoneyCents;
}

export interface TransferSummaryLine {
    fromName: string;
    toName: string;
    amountCents: MoneyCents;
}

export type TransferSummaryState =
    | { kind: 'empty' }
    | { kind: 'skipped' }
    | {
          kind: 'plan';
          member1: MemberSummaryLine;
          member2: MemberSummaryLine;
          transfer: TransferSummaryLine | null;
      };
