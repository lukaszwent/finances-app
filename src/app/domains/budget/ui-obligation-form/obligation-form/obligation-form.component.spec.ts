import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    createCategory,
    createMember,
    createPaymentDestination,
} from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    flushComponentUi,
    queryRequired,
    setInputValue,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    ObligationTemplate,
    SaveObligationTemplateInput,
} from '../../data/obligation-template.model';
import { ObligationFormComponent } from './obligation-form.component';

describe('ObligationFormComponent', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup(template: Nullable<ObligationTemplate> = null): Promise<{
        fixture: ComponentFixture<ObligationFormComponent>;
        emitted: SaveObligationTemplateInput[];
    }> {
        await TestBed.configureTestingModule({
            imports: [ObligationFormComponent],
        }).compileComponents();

        const fixture = TestBed.createComponent(ObligationFormComponent);
        const emitted: SaveObligationTemplateInput[] = [];

        fixture.componentInstance.submitted.subscribe((value) => emitted.push(value));
        fixture.componentRef.setInput('template', template);
        fixture.componentRef.setInput('categories', [
            createCategory({ id: 'cat-housing', name: 'Mieszkanie' }),
            createCategory({ id: 'cat-food', name: 'Jedzenie' }),
        ]);
        fixture.componentRef.setInput('destinations', [
            createPaymentDestination({ id: 'dest-bank', name: 'Bank PKO' }),
            createPaymentDestination({
                id: 'dest-joint',
                name: 'Konto wspólne',
                kind: 'JOINT_ACCOUNT',
            }),
        ]);
        fixture.componentRef.setInput('members', [
            createMember({ id: 'm-1', name: 'Jan' }),
            createMember({ id: 'm-2', name: 'Ania' }),
        ]);
        fixture.componentRef.setInput('defaultMonth', '2026-04');
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        return { fixture, emitted };
    }

    it('emits a normalized fixed bill template when valid inputs are submitted', async () => {
        const { fixture, emitted } = await setup();
        const root = fixture.nativeElement as HTMLElement;

        setInputValue(
            queryRequired<HTMLInputElement>(root, 'input[data-testid="obl-name"]'),
            '  Kredyt  ',
        );
        setInputValue(
            queryRequired<HTMLInputElement>(root, 'input[data-testid="obl-amount"]'),
            '3200,50',
        );
        setInputValue(
            queryRequired<HTMLInputElement>(root, 'input[data-testid="obl-due-day"]'),
            '15',
        );
        await flushComponentUi(fixture);

        queryRequired<HTMLButtonElement>(root, 'button[data-testid="obl-submit"]').click();
        await flushComponentUi(fixture);

        expect(emitted).toHaveLength(1);
        expect(emitted[0]).toEqual({
            id: undefined,
            name: 'Kredyt',
            categoryId: 'cat-housing',
            kind: 'FIXED_BILL',
            defaultAmountCents: 320_050,
            dueDayOfMonth: 15,
            paymentDestinationId: 'dest-bank',
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: null,
            billingCycle: 'MONTHLY',
            variableStrategy: 'NONE',
            isActive: true,
            activeFromMonth: '2026-04',
        });
    });

    it('shows variable cycle and strategy controls when editing a variable bill template', async () => {
        const template: ObligationTemplate = {
            id: 'tpl-elec',
            createdAt: 1_000,
            updatedAt: 1_000,
            deletedAt: null,
            name: 'Prąd PGE',
            categoryId: 'cat-housing',
            kind: 'VARIABLE_BILL',
            defaultAmountCents: 35_000,
            dueDayOfMonth: 20,
            paymentDestinationId: 'dest-bank',
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: null,
            billingCycle: 'BIMONTHLY',
            variableStrategy: 'ESTIMATE_THEN_ACTUAL',
            isActive: true,
            activeFromMonth: '2026-01',
        };
        const { fixture } = await setup(template);
        const root = fixture.nativeElement as HTMLElement;

        expect(root.querySelector('[data-testid="obl-cycle"]')).not.toBeNull();
        expect(root.querySelector('[data-testid="obl-strategy"]')).not.toBeNull();
    });

    it('shows joint account notice and hides payer selector for JOINT_POOL templates', async () => {
        const template: ObligationTemplate = {
            id: 'tpl-food',
            createdAt: 1_000,
            updatedAt: 1_000,
            deletedAt: null,
            name: 'Jedzenie',
            categoryId: 'cat-food',
            kind: 'JOINT_POOL',
            defaultAmountCents: 200_000,
            dueDayOfMonth: 1,
            paymentDestinationId: 'dest-joint',
            payerAssignmentMode: 'JOINT_ACCOUNT',
            pinnedMemberId: null,
            billingCycle: 'MONTHLY',
            variableStrategy: 'NONE',
            isActive: true,
            activeFromMonth: '2026-01',
        };
        const { fixture } = await setup(template);
        const root = fixture.nativeElement as HTMLElement;

        expect(root.querySelector('[data-testid="obl-payer-mode"]')).toBeNull();
        expect(root.querySelector('[data-testid="obl-joint-note"]')).not.toBeNull();
    });

    it('disables submit when amount or due day is invalid', async () => {
        const { fixture } = await setup();
        const root = fixture.nativeElement as HTMLElement;

        setInputValue(
            queryRequired<HTMLInputElement>(root, 'input[data-testid="obl-name"]'),
            'Czynsz',
        );
        setInputValue(
            queryRequired<HTMLInputElement>(root, 'input[data-testid="obl-amount"]'),
            '-10',
        );
        setInputValue(
            queryRequired<HTMLInputElement>(root, 'input[data-testid="obl-due-day"]'),
            '40',
        );
        await flushComponentUi(fixture);

        expect(
            queryRequired<HTMLButtonElement>(root, 'button[data-testid="obl-submit"]').disabled,
        ).toBe(true);
    });
});
