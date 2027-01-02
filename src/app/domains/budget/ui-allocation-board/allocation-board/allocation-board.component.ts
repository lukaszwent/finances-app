import { Component, computed, input, output } from '@angular/core';
import { AllocationJointColumnComponent } from '../../ui-allocation-joint-column/allocation-joint-column/allocation-joint-column.component';
import { AllocationMemberColumnComponent } from '../../ui-allocation-member-column/allocation-member-column/allocation-member-column.component';
import { AllocationPlan, MemberAllocation } from '../../util-allocation/allocation.types';
import {
    AllocationBoardMember,
    AllocationBoardMemberRef,
    JointMemberDeposit,
    PinToMemberEvent,
} from '../allocation-board.types';

interface MemberColumnEntry {
    member: AllocationBoardMember;
    otherMembers: readonly AllocationBoardMemberRef[];
    allocation: MemberAllocation;
}

@Component({
    selector: 'app-allocation-board',
    imports: [AllocationJointColumnComponent, AllocationMemberColumnComponent],
    templateUrl: './allocation-board.component.html',
    styleUrl: './allocation-board.component.scss',
})
export class AllocationBoardComponent {
    public readonly plan = input.required<AllocationPlan>();
    public readonly members = input.required<readonly AllocationBoardMember[]>();

    public readonly pinToMember = output<PinToMemberEvent>();
    public readonly moveToJoint = output<string>();
    public readonly resetToAuto = output<string>();

    protected readonly memberRefs = computed<readonly AllocationBoardMemberRef[]>(() =>
        this.members().map((member) => ({ id: member.id, name: member.name })),
    );
    protected readonly memberColumns = computed<readonly MemberColumnEntry[]>(() =>
        this.buildMemberColumns(),
    );
    protected readonly jointDeposits = computed<readonly JointMemberDeposit[]>(() =>
        this.buildJointDeposits(),
    );

    private buildMemberColumns(): readonly MemberColumnEntry[] {
        const allocationByMemberId = new Map(
            this.plan().memberAllocations.map((allocation) => [allocation.memberId, allocation]),
        );
        const allMembers = this.members();
        const entries: MemberColumnEntry[] = [];

        for (const member of allMembers) {
            const allocation = allocationByMemberId.get(member.id);

            if (!allocation) {
                continue;
            }

            entries.push({
                member,
                otherMembers: allMembers
                    .filter((candidate) => candidate.id !== member.id)
                    .map((candidate) => ({ id: candidate.id, name: candidate.name })),
                allocation,
            });
        }

        return entries;
    }

    private buildJointDeposits(): readonly JointMemberDeposit[] {
        const memberNameById = new Map(this.members().map((member) => [member.id, member.name]));

        return this.plan().memberAllocations.map((allocation) => ({
            memberId: allocation.memberId,
            memberName: memberNameById.get(allocation.memberId) ?? '',
            amountCents: allocation.jointDepositCents,
        }));
    }
}
