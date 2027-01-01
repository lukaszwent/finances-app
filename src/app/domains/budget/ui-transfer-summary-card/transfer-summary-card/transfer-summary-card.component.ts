import { Component, computed, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { formatPolishList } from '../../util-allocation/allocation-format-helpers/allocation-format-helpers';
import { AllocatedBill, AllocationPlan } from '../../util-allocation/allocation.types';
import { MemberSummaryLine, TransferSummaryState } from '../transfer-summary-card.types';

@Component({
    selector: 'app-transfer-summary-card',
    imports: [MatIcon, MoneyDisplayComponent],
    templateUrl: './transfer-summary-card.component.html',
    styleUrl: './transfer-summary-card.component.scss',
})
export class TransferSummaryCardComponent {
    public readonly plan = input.required<AllocationPlan>();
    public readonly member1Name = input.required<string>();
    public readonly member2Name = input.required<string>();

    protected readonly summaryState = computed(() => this.buildSummaryState());

    private buildSummaryState(): TransferSummaryState {
        const currentPlan = this.plan();
        const hasAnyObligation =
            currentPlan.member1Bills.length > 0 ||
            currentPlan.member2Bills.length > 0 ||
            currentPlan.jointBills.length > 0;

        if (!hasAnyObligation && currentPlan.totalCostCents === 0) {
            return { kind: 'empty' };
        }

        if (currentPlan.totalCostCents === 0) {
            return { kind: 'skipped' };
        }

        const name1 = this.member1Name();
        const name2 = this.member2Name();
        const member1 = this.buildMemberLine(
            name1,
            currentPlan.member1Bills,
            currentPlan.member1JointDepositCents,
        );
        const member2 = this.buildMemberLine(
            name2,
            currentPlan.member2Bills,
            currentPlan.member2JointDepositCents,
        );
        const balancing = currentPlan.balancingTransfer;
        const member1Overloaded = currentPlan.member1DirectCents > currentPlan.member1TargetCents;
        const transfer = balancing
            ? {
                  fromName: member1Overloaded ? name2 : name1,
                  toName: member1Overloaded ? name1 : name2,
                  amountCents: balancing.amountCents,
              }
            : null;

        return { kind: 'plan', member1, member2, transfer };
    }

    private buildMemberLine(
        name: string,
        bills: readonly AllocatedBill[],
        depositCents: MoneyCents,
    ): MemberSummaryLine {
        const activeNames = bills.filter((bill) => !bill.isSkipped).map((bill) => bill.name);

        return {
            name,
            billNamesLabel: formatPolishList(activeNames),
            depositCents,
        };
    }
}
