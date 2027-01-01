import { Component, computed, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { formatSharePercent } from '../../util-allocation/allocation-format-helpers/allocation-format-helpers';
import { AllocationPlan, BalancingTransfer } from '../../util-allocation/allocation.types';
import {
    MemberBoardColumn,
    MemberBoardTransferNotice,
    PinToMemberEvent,
} from '../allocation-board.types';

@Component({
    selector: 'app-allocation-board',
    imports: [MatIcon, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, MoneyDisplayComponent],
    templateUrl: './allocation-board.component.html',
    styleUrl: './allocation-board.component.scss',
})
export class AllocationBoardComponent {
    public readonly plan = input.required<AllocationPlan>();
    public readonly member1Name = input.required<string>();
    public readonly member1Id = input.required<string>();
    public readonly member1Color = input.required<string>();
    public readonly member1ShareBps = input.required<number>();
    public readonly member2Name = input.required<string>();
    public readonly member2Id = input.required<string>();
    public readonly member2Color = input.required<string>();
    public readonly member2ShareBps = input.required<number>();

    public readonly pinToMember = output<PinToMemberEvent>();
    public readonly moveToJoint = output<string>();
    public readonly resetToAuto = output<string>();

    protected readonly memberColumns = computed<readonly MemberBoardColumn[]>(() =>
        this.buildMemberColumns(),
    );

    protected onPinToMember(obligationId: string, memberId: string): void {
        this.pinToMember.emit({ obligationId, memberId });
    }

    private buildMemberColumns(): readonly MemberBoardColumn[] {
        const currentPlan = this.plan();
        const transfer = currentPlan.balancingTransfer;
        const member1Id = this.member1Id();
        const member1Name = this.member1Name();
        const member2Id = this.member2Id();
        const member2Name = this.member2Name();

        return [
            {
                testId: 'column-member-1',
                memberId: member1Id,
                memberName: member1Name,
                memberColor: this.member1Color(),
                partnerId: member2Id,
                partnerName: member2Name,
                sharePercentLabel: formatSharePercent(this.member1ShareBps()),
                bills: currentPlan.member1Bills,
                jointDepositCents: currentPlan.member1JointDepositCents,
                targetCents: currentPlan.member1TargetCents,
                transferNotice: this.resolveTransferNotice(transfer, member1Id, member2Name),
            },
            {
                testId: 'column-member-2',
                memberId: member2Id,
                memberName: member2Name,
                memberColor: this.member2Color(),
                partnerId: member1Id,
                partnerName: member1Name,
                sharePercentLabel: formatSharePercent(this.member2ShareBps()),
                bills: currentPlan.member2Bills,
                jointDepositCents: currentPlan.member2JointDepositCents,
                targetCents: currentPlan.member2TargetCents,
                transferNotice: this.resolveTransferNotice(transfer, member2Id, member1Name),
            },
        ];
    }

    private resolveTransferNotice(
        transfer: BalancingTransfer | null,
        memberId: string,
        partnerName: string,
    ): MemberBoardTransferNotice | null {
        if (!transfer) {
            return null;
        }

        if (transfer.fromMemberId === memberId) {
            return {
                kind: 'outgoing',
                counterpartName: partnerName,
                amountCents: transfer.amountCents,
            };
        }

        if (transfer.toMemberId === memberId) {
            return {
                kind: 'incoming',
                counterpartName: partnerName,
                amountCents: transfer.amountCents,
            };
        }

        return null;
    }
}
