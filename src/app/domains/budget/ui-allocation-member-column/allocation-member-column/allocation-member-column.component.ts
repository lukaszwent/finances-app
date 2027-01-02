import { Component, computed, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import {
    AllocationBoardMember,
    AllocationBoardMemberRef,
    MemberBoardTransferNotice,
    PinToMemberEvent,
} from '../../ui-allocation-board/allocation-board.types';
import { formatSharePercent } from '../../util-allocation/allocation-format-helpers/allocation-format-helpers';
import { BalancingTransfer, MemberAllocation } from '../../util-allocation/allocation.types';

@Component({
    selector: 'app-allocation-member-column',
    imports: [MatIcon, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, MoneyDisplayComponent],
    templateUrl: './allocation-member-column.component.html',
    styleUrl: './allocation-member-column.component.scss',
})
export class AllocationMemberColumnComponent {
    public readonly member = input.required<AllocationBoardMember>();
    public readonly otherMembers = input.required<readonly AllocationBoardMemberRef[]>();
    public readonly allocation = input.required<MemberAllocation>();
    public readonly transfers = input.required<readonly BalancingTransfer[]>();
    public readonly columnIndex = input.required<number>();

    public readonly pinToMember = output<PinToMemberEvent>();
    public readonly moveToJoint = output<string>();
    public readonly resetToAuto = output<string>();

    protected readonly testId = computed(() => `column-member-${this.columnIndex() + 1}`);
    protected readonly sharePercentLabel = computed(() =>
        formatSharePercent(this.member().shareBasisPoints),
    );
    protected readonly transferNotices = computed<readonly MemberBoardTransferNotice[]>(() =>
        this.buildTransferNotices(),
    );

    protected onPinToMember(obligationId: string, memberId: string): void {
        this.pinToMember.emit({ obligationId, memberId });
    }

    private buildTransferNotices(): readonly MemberBoardTransferNotice[] {
        const currentMemberId = this.member().id;
        const memberNameById = new Map(this.otherMembers().map((item) => [item.id, item.name]));
        const notices: MemberBoardTransferNotice[] = [];

        for (const transfer of this.transfers()) {
            if (transfer.fromMemberId === currentMemberId) {
                notices.push({
                    kind: 'outgoing',
                    counterpartId: transfer.toMemberId,
                    counterpartName: memberNameById.get(transfer.toMemberId) ?? '',
                    amountCents: transfer.amountCents,
                });
            } else if (transfer.toMemberId === currentMemberId) {
                notices.push({
                    kind: 'incoming',
                    counterpartId: transfer.fromMemberId,
                    counterpartName: memberNameById.get(transfer.fromMemberId) ?? '',
                    amountCents: transfer.amountCents,
                });
            }
        }

        return notices;
    }
}
