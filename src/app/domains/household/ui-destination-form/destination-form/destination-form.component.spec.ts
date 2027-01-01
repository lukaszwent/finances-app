import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Member } from '@finances-app/shared/data/member.model';
import { SavePaymentDestinationInput } from '@finances-app/shared/data/payment-destination.model';
import { describe, expect, it } from 'vitest';
import { DestinationFormComponent } from './destination-form.component';

const MEMBERS_FIXTURE: readonly Member[] = ['Jan', 'Ania'].map((name, index) => ({
    id: `m${index + 1}`,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    name,
    colorHex: '#1565C0',
    roleOrder: index === 0 ? 1 : 2,
    defaultPersonalAccountId: null,
}));

describe('DestinationFormComponent', () => {
    async function choose(
        fixture: ComponentFixture<DestinationFormComponent>,
        testId: string,
        label: string,
    ) {
        const el = fixture.nativeElement as HTMLElement;

        el.querySelector<HTMLElement>(
            `mat-select[data-testid="${testId}"] .mat-mdc-select-trigger`,
        )!.click();
        await fixture.whenStable();

        const option = Array.from(document.querySelectorAll<HTMLElement>('mat-option')).find(
            (candidate) => candidate.textContent?.trim() === label,
        );

        expect(option).toBeDefined();
        option!.click();
        await fixture.whenStable();
    }

    it('lets the user change the kind and the owner of an account', async () => {
        const fixture = TestBed.createComponent(DestinationFormComponent);
        let submitted: SavePaymentDestinationInput | null = null;

        fixture.componentRef.setInput('members', MEMBERS_FIXTURE);
        fixture.componentInstance.submitted.subscribe((value) => {
            submitted = value;
        });
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('mat-select')?.textContent?.trim()).toBe('Odbiorca zewnętrzny');

        await choose(fixture, 'dest-kind', 'Konto osobiste');
        await choose(fixture, 'dest-owner', 'Ania');

        const name = el.querySelector<HTMLInputElement>('input[data-testid="dest-name"]')!;

        name.value = 'Revolut';
        name.dispatchEvent(new Event('input'));
        await fixture.whenStable();
        el.querySelector<HTMLButtonElement>('button[data-testid="dest-submit"]')!.click();

        expect(submitted).toMatchObject({ kind: 'PERSONAL_ACCOUNT', ownerMemberId: 'm2' });
    });
});
