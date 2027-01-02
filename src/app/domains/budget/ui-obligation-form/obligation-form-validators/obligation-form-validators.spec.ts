import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { ObligationFormModel } from '../obligation-form.types';
import { applyObligationFormValidation } from './obligation-form-validators';

describe('applyObligationFormValidation', () => {
    function createForm(initial: ObligationFormModel) {
        return TestBed.runInInjectionContext(() => {
            const model = signal(initial);
            const obligationForm = form(model, (path) => applyObligationFormValidation(path));

            return { obligationForm };
        });
    }

    it('accepts a valid fixed bill model', () => {
        const { obligationForm } = createForm({
            name: 'Czynsz',
            categoryId: 'cat-1',
            kind: 'FIXED_BILL',
            amountPln: '900,00',
            dueDayOfMonth: '10',
            paymentDestinationId: 'dest-1',
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: '',
            billingCycle: 'MONTHLY',
            variableStrategy: 'NONE',
        });

        expect(obligationForm().valid()).toBe(true);
    });

    it('requires pinned member when payer mode is PINNED_MEMBER on non-joint obligations', () => {
        const { obligationForm } = createForm({
            name: 'Kredyt',
            categoryId: 'cat-1',
            kind: 'FIXED_BILL',
            amountPln: '3500,00',
            dueDayOfMonth: '10',
            paymentDestinationId: 'dest-1',
            payerAssignmentMode: 'PINNED_MEMBER',
            pinnedMemberId: '',
            billingCycle: 'MONTHLY',
            variableStrategy: 'NONE',
        });

        expect(obligationForm().invalid()).toBe(true);
    });

    it('rejects negative amount and out-of-range due day', () => {
        const { obligationForm } = createForm({
            name: 'Czynsz',
            categoryId: 'cat-1',
            kind: 'FIXED_BILL',
            amountPln: '-10',
            dueDayOfMonth: '40',
            paymentDestinationId: 'dest-1',
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: '',
            billingCycle: 'MONTHLY',
            variableStrategy: 'NONE',
        });

        expect(obligationForm().invalid()).toBe(true);
    });
});
