import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    flushComponentUi,
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    AllocationBoardMemberRef,
    JointMemberDeposit,
    PinToMemberEvent,
} from '../../ui-allocation-board/allocation-board.types';
import { AllocatedBill } from '../../util-allocation/allocation.types';
import { AllocationJointColumnComponent } from './allocation-joint-column.component';

const MEMBERS: readonly AllocationBoardMemberRef[] = [
    { id: 'member-jan', name: 'Jan' },
    { id: 'member-ania', name: 'Ania' },
    { id: 'member-ola', name: 'Ola' },
];

const DEPOSITS: readonly JointMemberDeposit[] = [
    { memberId: 'member-jan', memberName: 'Jan', amountCents: 70000 },
    { memberId: 'member-ania', memberName: 'Ania', amountCents: 90000 },
    { memberId: 'member-ola', memberName: 'Ola', amountCents: 60000 },
];

const JOINT_BILLS: readonly AllocatedBill[] = [
    {
        obligationId: 'groceries',
        name: 'Zakupy wspólne',
        effectiveAmountCents: 220000,
        isPinned: false,
        isEstimated: false,
        isSkipped: false,
        payerMode: 'JOINT_ACCOUNT',
    },
];

describe('AllocationJointColumnComponent', () => {
    let overlayContainer: Nullable<OverlayContainer> = null;

    afterEach(() => {
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        vi.restoreAllMocks();
    });

    async function setup(bills: readonly AllocatedBill[] = JOINT_BILLS) {
        TestBed.configureTestingModule({
            imports: [AllocationJointColumnComponent],
        });

        overlayContainer = TestBed.inject(OverlayContainer);

        const fixture: ComponentFixture<AllocationJointColumnComponent> = TestBed.createComponent(
            AllocationJointColumnComponent,
        );

        fixture.componentRef.setInput('deposits', DEPOSITS);
        fixture.componentRef.setInput('jointPoolTotalCents', 220000);
        fixture.componentRef.setInput('jointBills', bills);
        fixture.componentRef.setInput('members', MEMBERS);
        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, container: overlayContainer.getContainerElement() };
    }

    it('renders deposits for all members, pool total, and joint bills', async () => {
        const { fixture } = await setup();
        const text = normalizeWhitespace(
            queryRequired<HTMLElement>(fixture.nativeElement, '[data-testid="column-joint"]')
                .textContent ?? '',
        );

        expect(text).toContain('Wpłata Jan 700,00 zł');
        expect(text).toContain('Wpłata Ania 900,00 zł');
        expect(text).toContain('Wpłata Ola 600,00 zł');
        expect(text).toContain('Suma puli 2200,00 zł');
        expect(text).toContain('Zakupy wspólne');
    });

    it('emits pinToMember for any member and resetToAuto from joint bill menu', async () => {
        const { fixture, container } = await setup();
        const pinnedEvents: PinToMemberEvent[] = [];
        const autoEvents: string[] = [];

        fixture.componentInstance.pinToMember.subscribe((event) => pinnedEvents.push(event));
        fixture.componentInstance.resetToAuto.subscribe((id) => autoEvents.push(id));

        const trigger = queryRequired<HTMLButtonElement>(
            fixture.nativeElement,
            'button[data-testid="bill-actions-groceries"]',
        );

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-member-member-ola-groceries"]',
        ).click();
        await flushComponentUi(fixture);

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-auto-groceries"]',
        ).click();
        await flushComponentUi(fixture);

        expect(pinnedEvents).toEqual([{ obligationId: 'groceries', memberId: 'member-ola' }]);
        expect(autoEvents).toEqual(['groceries']);
    });
});
