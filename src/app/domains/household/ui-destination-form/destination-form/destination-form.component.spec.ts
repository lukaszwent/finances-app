import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createMember } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { Member } from '@finances-app/shared/data/member.model';
import { SavePaymentDestinationInput } from '@finances-app/shared/data/payment-destination.model';
import {
    queryRequired,
    setInputValue,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it } from 'vitest';
import { DestinationFormComponent } from './destination-form.component';

const MEMBERS_FIXTURE: readonly Member[] = [
    createMember({ id: 'm1', name: 'Jan', roleOrder: 1, defaultPersonalAccountId: null }),
    createMember({ id: 'm2', name: 'Ania', roleOrder: 2, defaultPersonalAccountId: null }),
];

describe('DestinationFormComponent', () => {
    async function choose(
        fixture: ComponentFixture<DestinationFormComponent>,
        testId: string,
        label: string,
    ) {
        const el = fixture.nativeElement as HTMLElement;

        queryRequired<HTMLElement>(
            el,
            `mat-select[data-testid="${testId}"] .mat-mdc-select-trigger`,
        ).click();
        await fixture.whenStable();

        const option = Array.from(document.querySelectorAll<HTMLElement>('mat-option')).find(
            (candidate) => candidate.textContent?.trim() === label,
        );

        if (!option) {
            throw new Error(`Expected mat-option with label "${label}" to exist.`);
        }

        option.click();
        await fixture.whenStable();
    }

    it('lets the user change the kind and the owner of an account', async () => {
        const fixture = TestBed.createComponent(DestinationFormComponent);
        let submitted: Nullable<SavePaymentDestinationInput> = null;

        fixture.componentRef.setInput('members', MEMBERS_FIXTURE);
        fixture.componentInstance.submitted.subscribe((value) => {
            submitted = value;
        });
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;

        expect(queryRequired<HTMLElement>(el, 'mat-select').textContent?.trim()).toBe(
            'Odbiorca zewnętrzny',
        );

        await choose(fixture, 'dest-kind', 'Konto osobiste');
        await choose(fixture, 'dest-owner', 'Ania');

        const name = queryRequired<HTMLInputElement>(el, 'input[data-testid="dest-name"]');

        setInputValue(name, 'Revolut');
        await fixture.whenStable();
        queryRequired<HTMLButtonElement>(el, 'button[data-testid="dest-submit"]').click();

        expect(submitted).toMatchObject({ kind: 'PERSONAL_ACCOUNT', ownerMemberId: 'm2' });
    });
});
