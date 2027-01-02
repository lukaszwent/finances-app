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
    AllocationBoardMember,
    AllocationBoardMemberRef,
    PinToMemberEvent,
} from '../../ui-allocation-board/allocation-board.types';
import { BalancingTransfer, MemberAllocation } from '../../util-allocation/allocation.types';
import { AllocationMemberColumnComponent } from './allocation-member-column.component';

const MEMBER_JAN: AllocationBoardMember = {
    id: 'member-jan',
    name: 'Jan',
    colorHex: '#1976d2',
    shareBasisPoints: 6000,
};

const OTHER_MEMBERS: readonly AllocationBoardMemberRef[] = [
    { id: 'member-ania', name: 'Ania' },
    { id: 'member-ola', name: 'Ola' },
];

const JAN_ALLOCATION: MemberAllocation = {
    memberId: 'member-jan',
    targetCents: 420000,
    directCents: 350000,
    jointDepositCents: 70000,
    bills: [
        {
            obligationId: 'mortgage',
            name: 'Kredyt hipoteczny',
            effectiveAmountCents: 350000,
            isPinned: true,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'PINNED_MEMBER',
        },
        {
            obligationId: 'electricity',
            name: 'Prąd',
            effectiveAmountCents: 50000,
            isPinned: false,
            isEstimated: true,
            isSkipped: false,
            payerMode: 'AUTO',
        },
    ],
};

describe('AllocationMemberColumnComponent', () => {
    let overlayContainer: Nullable<OverlayContainer> = null;

    afterEach(() => {
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        vi.restoreAllMocks();
    });

    async function setup(
        allocation: MemberAllocation = JAN_ALLOCATION,
        transfers: readonly BalancingTransfer[] = [],
    ) {
        TestBed.configureTestingModule({
            imports: [AllocationMemberColumnComponent],
        });

        overlayContainer = TestBed.inject(OverlayContainer);

        const fixture: ComponentFixture<AllocationMemberColumnComponent> = TestBed.createComponent(
            AllocationMemberColumnComponent,
        );

        fixture.componentRef.setInput('member', MEMBER_JAN);
        fixture.componentRef.setInput('otherMembers', OTHER_MEMBERS);
        fixture.componentRef.setInput('allocation', allocation);
        fixture.componentRef.setInput('transfers', transfers);
        fixture.componentRef.setInput('columnIndex', 0);
        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, container: overlayContainer.getContainerElement() };
    }

    it('renders bills, pin indicator, deposit, and formatted share percent', async () => {
        const { fixture } = await setup();
        const section = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="column-member-1"]',
        );
        const text = normalizeWhitespace(section.textContent ?? '');

        expect(text).toContain('Jan płaci');
        expect(text).toContain('Kredyt hipoteczny');
        expect(text).toContain('3500,00 zł');
        expect(text).toContain('Prąd');
        expect(text).toContain('Szacunek');
        expect(text).toContain('700,00 zł');
        expect(text).toContain('Razem (60%)');
        expect(text).toContain('4200,00 zł');
        expect(section.querySelectorAll('[aria-label="Przypisane ręcznie"]')).toHaveLength(1);
    });

    it('renders outgoing and incoming balancing transfer notices', async () => {
        const transfers: readonly BalancingTransfer[] = [
            { fromMemberId: 'member-jan', toMemberId: 'member-ania', amountCents: 15000 },
            { fromMemberId: 'member-ola', toMemberId: 'member-jan', amountCents: 20000 },
        ];
        const { fixture } = await setup(JAN_ALLOCATION, transfers);
        const el = fixture.nativeElement as HTMLElement;

        expect(
            normalizeWhitespace(
                queryRequired<HTMLElement>(el, '[data-testid="balancing-transfer"]').textContent ??
                    '',
            ),
        ).toContain('Przelew wyrównawczy do: Ania 150,00 zł');
        expect(
            normalizeWhitespace(
                queryRequired<HTMLElement>(el, '[data-testid="balancing-transfer-incoming"]')
                    .textContent ?? '',
            ),
        ).toContain('Otrzymasz od: Ola 200,00 zł');
    });

    it('emits pinToMember for any other member, moveToJoint, and resetToAuto from bill menu', async () => {
        const { fixture, container } = await setup();
        const pinnedEvents: PinToMemberEvent[] = [];
        const jointEvents: string[] = [];
        const autoEvents: string[] = [];

        fixture.componentInstance.pinToMember.subscribe((event) => pinnedEvents.push(event));
        fixture.componentInstance.moveToJoint.subscribe((id) => jointEvents.push(id));
        fixture.componentInstance.resetToAuto.subscribe((id) => autoEvents.push(id));

        const trigger = queryRequired<HTMLButtonElement>(
            fixture.nativeElement,
            'button[data-testid="bill-actions-mortgage"]',
        );

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-member-member-ola-mortgage"]',
        ).click();
        await flushComponentUi(fixture);

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-joint-mortgage"]',
        ).click();
        await flushComponentUi(fixture);

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-auto-mortgage"]',
        ).click();
        await flushComponentUi(fixture);

        expect(pinnedEvents).toEqual([{ obligationId: 'mortgage', memberId: 'member-ola' }]);
        expect(jointEvents).toEqual(['mortgage']);
        expect(autoEvents).toEqual(['mortgage']);
    });
});
