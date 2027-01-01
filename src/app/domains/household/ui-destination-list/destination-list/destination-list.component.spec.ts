import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Member } from '@finances-app/shared/data/member.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';
import { describe, expect, it } from 'vitest';
import { DestinationListComponent } from './destination-list.component';

const MEMBERS_FIXTURE: readonly Member[] = [
    {
        id: 'm1',
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        name: 'Jan',
        colorHex: '#1565C0',
        roleOrder: 1,
        defaultPersonalAccountId: 'p1',
    },
    {
        id: 'm2',
        createdAt: 2,
        updatedAt: 2,
        deletedAt: null,
        name: 'Ania',
        colorHex: '#AD1457',
        roleOrder: 2,
        defaultPersonalAccountId: 'p2',
    },
];

const JOINT_1: PaymentDestination = {
    id: 'j1',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    name: 'Konto wspólne ING',
    kind: 'JOINT_ACCOUNT',
    ownerMemberId: null,
    accountNumberOrHint: '...1111',
};

const JOINT_2: PaymentDestination = {
    id: 'j2',
    createdAt: 2,
    updatedAt: 2,
    deletedAt: null,
    name: 'Konto oszczędnościowe',
    kind: 'JOINT_ACCOUNT',
    ownerMemberId: null,
    accountNumberOrHint: '...2222',
};

const PERSONAL_1: PaymentDestination = {
    id: 'p1',
    createdAt: 3,
    updatedAt: 3,
    deletedAt: null,
    name: 'mBank Jan',
    kind: 'PERSONAL_ACCOUNT',
    ownerMemberId: 'm1',
    accountNumberOrHint: '',
};

const PAYEE_1: PaymentDestination = {
    id: 'e1',
    createdAt: 4,
    updatedAt: 4,
    deletedAt: null,
    name: 'Wspólnota mieszkaniowa',
    kind: 'EXTERNAL_PAYEE',
    ownerMemberId: null,
    accountNumberOrHint: '12 3456',
};

describe('DestinationListComponent', () => {
    async function setup(jointAccounts: readonly PaymentDestination[] = [JOINT_1]) {
        const fixture: ComponentFixture<DestinationListComponent> =
            TestBed.createComponent(DestinationListComponent);

        fixture.componentRef.setInput('members', MEMBERS_FIXTURE);
        fixture.componentRef.setInput('jointAccounts', jointAccounts);
        fixture.componentRef.setInput('personalAccounts', [PERSONAL_1]);
        fixture.componentRef.setInput('externalPayees', [PAYEE_1]);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders all 3 groups and disables delete on the sole joint account', async () => {
        const fixture = await setup([JOINT_1]);
        const el = fixture.nativeElement as HTMLElement;

        expect(el.textContent).toContain('Konto wspólne ING');
        expect(el.textContent).toContain('mBank Jan');
        expect(el.textContent).toContain('Domyślne');
        expect(el.textContent).toContain('Wspólnota mieszkaniowa');

        const deleteJointBtn = el.querySelector<HTMLButtonElement>(
            'button[data-testid="delete-destination-j1"]',
        );

        expect(deleteJointBtn?.disabled).toBe(true);
    });

    it('enables deleting joint accounts when 2+ exist and emits add, edit and delete events', async () => {
        const fixture = await setup([JOINT_1, JOINT_2]);
        const el = fixture.nativeElement as HTMLElement;
        let addedKind: PaymentDestinationKind | null = null;
        let edited: PaymentDestination | null = null;
        let deleted: PaymentDestination | null = null;

        fixture.componentInstance.addRequested.subscribe((kind) => {
            addedKind = kind;
        });
        fixture.componentInstance.editRequested.subscribe((dest) => {
            edited = dest;
        });
        fixture.componentInstance.deleteRequested.subscribe((dest) => {
            deleted = dest;
        });

        const deleteJointBtn = el.querySelector<HTMLButtonElement>(
            'button[data-testid="delete-destination-j1"]',
        );

        expect(deleteJointBtn?.disabled).toBe(false);

        el.querySelector<HTMLButtonElement>('button[data-testid="add-EXTERNAL_PAYEE"]')?.click();
        el.querySelector<HTMLButtonElement>('button[data-testid="edit-destination-e1"]')?.click();
        deleteJointBtn?.click();

        expect(addedKind).toBe('EXTERNAL_PAYEE');
        expect(edited).toEqual(PAYEE_1);
        expect(deleted).toEqual(JOINT_1);
    });
});
