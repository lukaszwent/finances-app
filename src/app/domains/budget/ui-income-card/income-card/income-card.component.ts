import { Component, computed, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Member } from '@finances-app/shared/data/member.model';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { MonthlyIncome } from '../../data/monthly-income.model';
import { IncomeItemRowComponent } from '../../ui-income-item-row/income-item-row/income-item-row.component';
import { formatBpsPercent } from '../../util-ratio/format-bps-percent/format-bps-percent';

@Component({
    selector: 'app-income-card',
    imports: [IncomeItemRowComponent, MatButton, MatIcon, MoneyDisplayComponent],
    templateUrl: './income-card.component.html',
    styleUrl: './income-card.component.scss',
})
export class IncomeCardComponent {
    public readonly member = input.required<Member>();
    public readonly incomes = input.required<readonly MonthlyIncome[]>();
    public readonly totalCents = input.required<MoneyCents>();
    public readonly shareBasisPoints = input.required<number>();
    public readonly testIdPrefix = input.required<string>();
    public readonly disabled = input(false);

    public readonly addIncome = output<void>();
    public readonly editIncome = output<MonthlyIncome>();
    public readonly deleteIncome = output<MonthlyIncome>();
    public readonly toggleReceived = output<MonthlyIncome>();

    protected readonly sharePercentLabel = computed(() =>
        formatBpsPercent(this.shareBasisPoints()),
    );
}
