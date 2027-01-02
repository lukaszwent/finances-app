import { inject } from '@angular/core';
import { BudgetIncomeStore } from '../budget-income/budget-income.store';

export function budgetIncomePreloadGuard(): boolean {
    void inject(BudgetIncomeStore).ensureLoaded();

    return true;
}
