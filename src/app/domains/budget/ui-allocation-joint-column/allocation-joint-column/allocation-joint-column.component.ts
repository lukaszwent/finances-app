import { Component, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import {
    AllocationBoardMemberRef,
    JointMemberDeposit,
    PinToMemberEvent,
} from '../../ui-allocation-board/allocation-board.types';
import { AllocatedBill } from '../../util-allocation/allocation.types';

@Component({
    selector: 'app-allocation-joint-column',
    imports: [MatIcon, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, MoneyDisplayComponent],
    templateUrl: './allocation-joint-column.component.html',
    styleUrl: './allocation-joint-column.component.scss',
})
export class AllocationJointColumnComponent {
    public readonly deposits = input.required<readonly JointMemberDeposit[]>();
    public readonly jointPoolTotalCents = input.required<MoneyCents>();
    public readonly jointBills = input.required<readonly AllocatedBill[]>();
    public readonly members = input.required<readonly AllocationBoardMemberRef[]>();

    public readonly pinToMember = output<PinToMemberEvent>();
    public readonly resetToAuto = output<string>();

    protected onPinToMember(obligationId: string, memberId: string): void {
        this.pinToMember.emit({ obligationId, memberId });
    }
}
