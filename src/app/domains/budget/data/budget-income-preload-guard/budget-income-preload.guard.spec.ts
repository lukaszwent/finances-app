import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { BudgetIncomeStore } from '../budget-income/budget-income.store';
import { budgetIncomePreloadGuard } from './budget-income-preload.guard';

describe('budgetIncomePreloadGuard', () => {
    it('triggers BudgetIncomeStore.ensureLoaded and allows route activation', () => {
        const ensureLoadedSpy = vi.fn().mockResolvedValue(undefined);

        TestBed.configureTestingModule({
            providers: [
                { provide: BudgetIncomeStore, useValue: { ensureLoaded: ensureLoadedSpy } },
            ],
        });

        const result = TestBed.runInInjectionContext(() => budgetIncomePreloadGuard());

        expect(result).toBe(true);
        expect(ensureLoadedSpy).toHaveBeenCalledOnce();
    });
});
