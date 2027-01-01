import { Component, computed, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { Category } from '@finances-app/shared/data/category.model';
import { Member } from '@finances-app/shared/data/member.model';
import { PaymentDestination } from '@finances-app/shared/data/payment-destination.model';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MonthlyObligation } from '../../data/monthly-obligation.model';
import {
    getAmountStatusLabel,
    getPayerModeLabel,
} from '../../util-obligations/obligation-labels/obligation-labels';

@Component({
    selector: 'app-monthly-obligation-list',
    imports: [MatButton, MoneyDisplayComponent],
    templateUrl: './monthly-obligation-list.component.html',
    styleUrl: './monthly-obligation-list.component.scss',
})
export class MonthlyObligationListComponent {
    public readonly obligations = input.required<readonly MonthlyObligation[]>();
    public readonly categories = input.required<readonly Category[]>();
    public readonly destinations = input.required<readonly PaymentDestination[]>();
    public readonly members = input.required<readonly Member[]>();
    public readonly yearMonth = input.required<YearMonth>();

    public readonly changeAmountRequested = output<MonthlyObligation>();
    public readonly activateSkippedRequested = output<MonthlyObligation>();

    protected readonly rows = computed(() => this.buildRows());

    private buildRows() {
        const categoryNames = new Map(this.categories().map((item) => [item.id, item.name]));
        const destinationNames = new Map(this.destinations().map((item) => [item.id, item.name]));
        const memberNames = new Map(this.members().map((item) => [item.id, item.name]));

        return this.obligations().map((obligation) => ({
            obligation,
            statusLabel: getAmountStatusLabel(obligation.amountStatus),
            categoryName: categoryNames.get(obligation.categoryId) ?? 'Inne',
            destinationName: destinationNames.get(obligation.paymentDestinationId) ?? '—',
            payerLabel: this.resolvePayerLabel(obligation, memberNames),
        }));
    }

    private resolvePayerLabel(
        obligation: MonthlyObligation,
        memberNames: ReadonlyMap<string, string>,
    ): string {
        if (obligation.payerMode === 'PINNED_MEMBER' && obligation.assignedMemberId) {
            return memberNames.get(obligation.assignedMemberId) ?? 'Przypisany domownik';
        }

        return getPayerModeLabel(obligation.payerMode);
    }
}
