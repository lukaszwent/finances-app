import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    flushComponentUi,
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AllocationPlan } from '../../util-allocation/allocation.types';
import { PinToMemberEvent } from '../allocation-board.types';
import { AllocationBoardComponent } from './allocation-board.component';

const MEMBER_1_ID = 'member-jan';
const MEMBER_2_ID = 'member-ania';

const STANDARD_PLAN: AllocationPlan = {
    totalCostCents: 700000,
    jointPoolTotalCents: 220000,
    member1TargetCents: 420000,
    member2TargetCents: 280000,
    member1DirectCents: 350000,
    member2DirectCents: 130000,
    member1JointDepositCents: 70000,
    member2JointDepositCents: 150000,
    member1Bills: [
        {
            obligationId: 'mortgage',
            name: 'Kredyt hipoteczny',
            effectiveAmountCents: 350000,
            isPinned: true,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'PINNED_MEMBER',
        },
    ],
    member2Bills: [
        {
            obligationId: 'hoa',
            name: 'Czynsz',
            effectiveAmountCents: 80000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'AUTO',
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
    jointBills: [
        {
            obligationId: 'groceries',
            name: 'Zakupy wspólne',
            effectiveAmountCents: 220000,
            isPinned: false,
            isEstimated: false,
            isSkipped: false,
            payerMode: 'JOINT_ACCOUNT',
        },
    ],
    balancingTransfer: null,
    usedGreedyFallback: false,
};

const OVERLOAD_PLAN: AllocationPlan = {
    ...STANDARD_PLAN,
    jointPoolTotalCents: 170000,
    member1DirectCents: 450000,
    member2DirectCents: 80000,
    member1JointDepositCents: 0,
    member2JointDepositCents: 170000,
    balancingTransfer: {
        fromMemberId: MEMBER_2_ID,
        toMemberId: MEMBER_1_ID,
        amountCents: 30000,
    },
};

describe('AllocationBoardComponent', () => {
    let overlayContainer: OverlayContainer | null = null;

    afterEach(() => {
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        vi.restoreAllMocks();
    });

    async function setup(plan: AllocationPlan = STANDARD_PLAN) {
        TestBed.configureTestingModule({
            imports: [AllocationBoardComponent],
        });

        overlayContainer = TestBed.inject(OverlayContainer);

        const fixture: ComponentFixture<AllocationBoardComponent> =
            TestBed.createComponent(AllocationBoardComponent);

        fixture.componentRef.setInput('plan', plan);
        fixture.componentRef.setInput('member1Name', 'Jan');
        fixture.componentRef.setInput('member1Id', MEMBER_1_ID);
        fixture.componentRef.setInput('member1Color', '#1976d2');
        fixture.componentRef.setInput('member1ShareBps', 6000);
        fixture.componentRef.setInput('member2Name', 'Ania');
        fixture.componentRef.setInput('member2Id', MEMBER_2_ID);
        fixture.componentRef.setInput('member2Color', '#c2185b');
        fixture.componentRef.setInput('member2ShareBps', 4000);
        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, container: overlayContainer.getContainerElement() };
    }

    it('renders all three columns with bills, deposits, and target percentages', async () => {
        const { fixture } = await setup();
        const el = fixture.nativeElement as HTMLElement;
        const col1 = normalizeWhitespace(
            queryRequired<HTMLElement>(el, '[data-testid="column-member-1"]').textContent ?? '',
        );
        const col2 = normalizeWhitespace(
            queryRequired<HTMLElement>(el, '[data-testid="column-member-2"]').textContent ?? '',
        );
        const colJoint = normalizeWhitespace(
            queryRequired<HTMLElement>(el, '[data-testid="column-joint"]').textContent ?? '',
        );

        expect(col1).toContain('Jan płaci');
        expect(col1).toContain('Kredyt hipoteczny');
        expect(col1).toContain('3500,00 zł');
        expect(col1).toContain('700,00 zł');
        expect(col1).toContain('Razem (60%)');
        expect(col1).toContain('4200,00 zł');

        expect(col2).toContain('Ania płaci');
        expect(col2).toContain('Czynsz');
        expect(col2).toContain('Prąd');
        expect(col2).toContain('Szacunek');
        expect(col2).toContain('1500,00 zł');
        expect(col2).toContain('Razem (40%)');
        expect(col2).toContain('2800,00 zł');

        expect(colJoint).toContain('Konto wspólne — pula');
        expect(colJoint).toContain('Zakupy wspólne');
        expect(colJoint).toContain('2200,00 zł');
    });

    it('shows a pin icon only on manually pinned bills', async () => {
        const { fixture } = await setup();
        const col1 = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="column-member-1"]',
        );
        const col2 = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="column-member-2"]',
        );

        expect(col1.querySelectorAll('[aria-label="Przypisane ręcznie"]')).toHaveLength(1);
        expect(col2.querySelectorAll('[aria-label="Przypisane ręcznie"]')).toHaveLength(0);
    });

    it('shows outgoing and incoming balancing transfer indicators when a member is overloaded', async () => {
        const { fixture } = await setup(OVERLOAD_PLAN);
        const el = fixture.nativeElement as HTMLElement;
        const outgoing = queryRequired<HTMLElement>(el, '[data-testid="balancing-transfer"]');
        const incoming = queryRequired<HTMLElement>(
            el,
            '[data-testid="balancing-transfer-incoming"]',
        );

        expect(normalizeWhitespace(outgoing.textContent ?? '')).toContain(
            'Przelew wyrównawczy do: Jan 300,00 zł',
        );
        expect(normalizeWhitespace(incoming.textContent ?? '')).toContain(
            'Otrzymasz od: Ania 300,00 zł',
        );
    });

    it('emits pinToMember, moveToJoint, and resetToAuto from a pinned member bill menu', async () => {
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
            'button[data-testid="reassign-partner-mortgage"]',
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

        expect(pinnedEvents).toEqual([{ obligationId: 'mortgage', memberId: MEMBER_2_ID }]);
        expect(jointEvents).toEqual(['mortgage']);
        expect(autoEvents).toEqual(['mortgage']);
    });

    it('emits pinToMember for both partners from a joint account bill menu', async () => {
        const { fixture, container } = await setup();
        const pinnedEvents: PinToMemberEvent[] = [];

        fixture.componentInstance.pinToMember.subscribe((event) => pinnedEvents.push(event));

        const trigger = queryRequired<HTMLButtonElement>(
            fixture.nativeElement,
            'button[data-testid="bill-actions-groceries"]',
        );

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-member1-groceries"]',
        ).click();
        await flushComponentUi(fixture);

        trigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-member2-groceries"]',
        ).click();
        await flushComponentUi(fixture);

        expect(pinnedEvents).toEqual([
            { obligationId: 'groceries', memberId: MEMBER_1_ID },
            { obligationId: 'groceries', memberId: MEMBER_2_ID },
        ]);
    });

    it('renders the greedy fallback notice when usedGreedyFallback is true', async () => {
        const { fixture } = await setup({ ...STANDARD_PLAN, usedGreedyFallback: true });
        const text = normalizeWhitespace((fixture.nativeElement as HTMLElement).textContent ?? '');

        expect(text).toContain('Użyto przybliżonego podziału (ponad 18 automatycznych rachunków).');
    });
});
