import { computed, inject, Service } from '@angular/core';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { allocateMonthlyObligations } from '../../util-allocation/allocate-monthly-obligations/allocate-monthly-obligations';
import {
    AllocationObligationItem,
    AllocationPlan,
    ObligationPayerMode,
} from '../../util-allocation/allocation.types';
import { PayerAssignmentMode } from '../../util-obligations/obligation-planning.types';
import { BudgetIncomeStore } from '../budget-income/budget-income.store';
import { MonthlyObligation } from '../monthly-obligation.model';
import { ObligationsStore } from '../obligations/obligations.store';

@Service()
export class BudgetAllocationFacade {
    private readonly incomeStore = inject(BudgetIncomeStore);
    private readonly obligationsStore = inject(ObligationsStore);
    private readonly householdStore = inject(HouseholdDirectoryStore);

    public readonly obligationsState = this.obligationsStore.state;
    public readonly member1 = computed(() => this.householdStore.members()[0] ?? null);
    public readonly member2 = computed(() => this.householdStore.members()[1] ?? null);
    public readonly ratio = this.incomeStore.ratio;
    public readonly allocationPlan = computed<AllocationPlan | null>(() =>
        this.computeAllocationPlan(),
    );

    public async ensureLoaded(): Promise<void> {
        await Promise.all([
            this.householdStore.ensureLoaded(),
            this.incomeStore.ensureLoaded(),
            this.obligationsStore.ensureLoaded(),
        ]);
    }

    public async reloadObligations(): Promise<void> {
        await this.obligationsStore.reload();
    }

    public async pinObligationToMember(obligationId: string, memberId: string): Promise<void> {
        await this.obligationsStore.updateObligationAssignment(
            obligationId,
            'PINNED_MEMBER',
            memberId,
        );
    }

    public async setObligationAuto(obligationId: string): Promise<void> {
        await this.obligationsStore.updateObligationAssignment(obligationId, 'AUTO_OPTIMAL', null);
    }

    public async setObligationJointAccount(obligationId: string): Promise<void> {
        await this.obligationsStore.updateObligationAssignment(obligationId, 'JOINT_ACCOUNT', null);
    }

    private computeAllocationPlan(): AllocationPlan | null {
        const firstMember = this.member1();
        const secondMember = this.member2();

        if (!firstMember || !secondMember) {
            return null;
        }

        const obligations = this.obligationsStore
            .monthlyObligations()
            .map((obligation) => this.mapObligationToAllocationItem(obligation));

        return allocateMonthlyObligations({
            member1Id: firstMember.id,
            member2Id: secondMember.id,
            weights: this.incomeStore.ratio().weights,
            obligations,
        });
    }

    private mapObligationToAllocationItem(obligation: MonthlyObligation): AllocationObligationItem {
        return {
            id: obligation.id,
            name: obligation.name,
            kind: obligation.kind,
            payerMode: this.mapPayerMode(obligation.payerMode),
            assignedMemberId: obligation.assignedMemberId,
            plannedAmountCents: obligation.plannedAmountCents,
            actualAmountCents: obligation.actualAmountCents,
            amountStatus: obligation.amountStatus,
        };
    }

    private mapPayerMode(mode: PayerAssignmentMode): ObligationPayerMode {
        if (mode === 'AUTO_OPTIMAL') {
            return 'AUTO';
        }

        return mode;
    }
}
