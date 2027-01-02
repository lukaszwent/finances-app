import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    createMember,
    createPaymentDestination,
} from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { Member } from '@finances-app/shared/data/member.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it } from 'vitest';
import { DestinationListComponent } from './destination-list.component';

const MEMBERS_FIXTURE: readonly Member[] = [
    createMember({
        id: 'm1',
        name: 'Jan',
        colorHex: '#1565C0',
        roleOrder: 1,
        defaultPersonalAccountId: 'p1',
    }),
    createMember({
        id: 'm2',
        createdAt: 2_000,
        updatedAt: 2_000,
        name: 'Ania',
        colorHex: '#AD1457',
        roleOrder: 2,
        defaultPersonalAccountId: 'p2',
    }),
];

const JOINT_1 = createPaymentDestination({
    id: 'j1',
    name: 'Konto wspólne ING',
    kind: 'JOINT_ACCOUNT',
    accountNumberOrHint: '...1111',
});
const JOINT_2 = createPaymentDestination({
    id: 'j2',
    createdAt: 2_000,
    updatedAt: 2_000,
    name: 'Konto oszczędnościowe',
    kind: 'JOINT_ACCOUNT',
    accountNumberOrHint: '...2222',
});
const PERSONAL_1 = createPaymentDestination({
    id: 'p1',
    createdAt: 3_000,
    updatedAt: 3_000,
    name: 'mBank Jan',
    kind: 'PERSONAL_ACCOUNT',
    ownerMemberId: 'm1',
});
const PAYEE_1 = createPaymentDestination({
    id: 'e1',
    createdAt: 4_000,
    updatedAt: 4_000,
    name: 'Wspólnota mieszkaniowa',
    kind: 'EXTERNAL_PAYEE',
    accountNumberOrHint: '12 3456',
});

interface SetupOptions {
    jointAccounts?: readonly PaymentDestination[];
    personalAccounts?: readonly PaymentDestination[];
    externalPayees?: readonly PaymentDestination[];
}

describe('DestinationListComponent', () => {
    async function setup(options: SetupOptions = {}) {
        const fixture: ComponentFixture<DestinationListComponent> =
            TestBed.createComponent(DestinationListComponent);

        fixture.componentRef.setInput('members', MEMBERS_FIXTURE);
        fixture.componentRef.setInput('jointAccounts', options.jointAccounts ?? [JOINT_1]);
        fixture.componentRef.setInput('personalAccounts', options.personalAccounts ?? [PERSONAL_1]);
        fixture.componentRef.setInput('externalPayees', options.externalPayees ?? [PAYEE_1]);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders empty-state messages when all destination groups are empty', async () => {
        const fixture = await setup({
            jointAccounts: [],
            personalAccounts: [],
            externalPayees: [],
        });
        const el = fixture.nativeElement as HTMLElement;

        expect(el.textContent).toContain('Brak kont wspólnych.');
        expect(el.textContent).toContain('Brak kont osobistych.');
        expect(el.textContent).toContain(
            'Brak odbiorców zewnętrznych (np. wspólnota, dostawca prądu).',
        );
    });

    it('renders all 3 groups and disables delete on the sole joint account', async () => {
        const fixture = await setup({ jointAccounts: [JOINT_1] });
        const el = fixture.nativeElement as HTMLElement;
        const deleteJointBtn = queryRequired<HTMLButtonElement>(
            el,
            'button[data-testid="delete-destination-j1"]',
        );

        expect(el.textContent).toContain('Konto wspólne ING');
        expect(el.textContent).toContain('mBank Jan');
        expect(el.textContent).toContain('Domyślne');
        expect(el.textContent).toContain('Wspólnota mieszkaniowa');
        expect(deleteJointBtn.disabled).toBe(true);
    });

    it('enables deleting joint accounts when 2 or more exist', async () => {
        const fixture = await setup({ jointAccounts: [JOINT_1, JOINT_2] });
        const deleteJointBtn = queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="delete-destination-j1"]',
        );

        expect(deleteJointBtn.disabled).toBe(false);
    });

    it('emits addRequested with the section kind when add button is clicked', async () => {
        const fixture = await setup({ jointAccounts: [JOINT_1, JOINT_2] });
        let addedKind: Nullable<PaymentDestinationKind> = null;

        fixture.componentInstance.addRequested.subscribe((kind) => {
            addedKind = kind;
        });

        queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="add-EXTERNAL_PAYEE"]',
        ).click();

        expect(addedKind).toBe('EXTERNAL_PAYEE');
    });

    it('emits editRequested when an item edit button is clicked', async () => {
        const fixture = await setup({ jointAccounts: [JOINT_1, JOINT_2] });
        let edited: Nullable<PaymentDestination> = null;

        fixture.componentInstance.editRequested.subscribe((dest) => {
            edited = dest;
        });

        queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="edit-destination-e1"]',
        ).click();

        expect(edited).toEqual(PAYEE_1);
    });

    it('emits deleteRequested when an enabled item delete button is clicked', async () => {
        const fixture = await setup({ jointAccounts: [JOINT_1, JOINT_2] });
        let deleted: Nullable<PaymentDestination> = null;

        fixture.componentInstance.deleteRequested.subscribe((dest) => {
            deleted = dest;
        });

        queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="delete-destination-j1"]',
        ).click();

        expect(deleted).toEqual(JOINT_1);
    });
});
