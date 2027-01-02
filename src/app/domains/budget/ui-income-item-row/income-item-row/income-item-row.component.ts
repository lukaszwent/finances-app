import { Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { EditDeleteActionsComponent } from '@finances-app/shared/ui-list/edit-delete-actions/edit-delete-actions.component';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { MonthlyIncome } from '../../data/monthly-income.model';

@Component({
    selector: 'app-income-item-row',
    imports: [EditDeleteActionsComponent, MatButton, MatIcon, MoneyDisplayComponent],
    templateUrl: './income-item-row.component.html',
    styleUrl: './income-item-row.component.scss',
})
export class IncomeItemRowComponent {
    public readonly income = input.required<MonthlyIncome>();
    public readonly disabled = input(false);

    public readonly edit = output<MonthlyIncome>();
    public readonly delete = output<MonthlyIncome>();
    public readonly toggleReceived = output<MonthlyIncome>();
}
