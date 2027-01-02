import { Component, computed, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { formatPolishList } from '../../util-allocation/allocation-format-helpers/allocation-format-helpers';
import { AllocatedBill, AllocationPlan } from '../../util-allocation/allocation.types';
import {
    MemberSummaryLine,
    TransferSummaryLine,
    TransferSummaryMember,
    TransferSummaryState,
} from '../transfer-summary-card.types';

@Component({
    selector: 'app-transfer-summary-card',
    imports: [MatIcon, MoneyDisplayComponent],
    templateUrl: './transfer-summary-card.component.html',
    styleUrl: './transfer-summary-card.component.scss',
})
export class TransferSummaryCardComponent {
    public readonly plan = input.required<AllocationPlan>();
    public readonly members = input.required<readonly TransferSummaryMember[]>();

    protected readonly summaryState = computed(() => this.buildSummaryState());

    private buildSummaryState(): TransferSummaryState {
        const currentPlan = this.plan();
        const hasMemberBills = currentPlan.memberAllocations.some(
            (allocation) => allocation.bills.length > 0,
        );
        const hasAnyObligation = hasMemberBills || currentPlan.jointBills.length > 0;

        if (!hasAnyObligation && currentPlan.totalCostCents === 0) {
            return { kind: 'empty' };
        }

        if (currentPlan.totalCostCents === 0) {
            return { kind: 'skipped' };
        }

        const memberNameById = new Map(this.members().map((member) => [member.id, member.name]));
        const memberLines = currentPlan.memberAllocations.map((allocation) =>
            this.buildMemberLine(
                allocation.memberId,
                memberNameById.get(allocation.memberId) ?? '',
                allocation.bills,
                allocation.jointDepositCents,
            ),
        );
        const transfers: readonly TransferSummaryLine[] = currentPlan.balancingTransfers.map(
            (transfer) => ({
                fromMemberId: transfer.fromMemberId,
                fromName: memberNameById.get(transfer.fromMemberId) ?? '',
                toMemberId: transfer.toMemberId,
                toName: memberNameById.get(transfer.toMemberId) ?? '',
                amountCents: transfer.amountCents,
            }),
        );

        return { kind: 'plan', members: memberLines, transfers };
    }

    private buildMemberLine(
        memberId: string,
        name: string,
        bills: readonly AllocatedBill[],
        depositCents: MoneyCents,
    ): MemberSummaryLine {
        const activeNames = bills.filter((bill) => !bill.isSkipped).map((bill) => bill.name);

        return {
            memberId,
            name,
            billNamesLabel: formatPolishList(activeNames),
            depositCents,
        };
    }
}
