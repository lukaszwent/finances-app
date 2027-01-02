import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    flushComponentUi,
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AllocationPlan } from '../../util-allocation/allocation.types';
import { AllocationBoardMember, PinToMemberEvent } from '../allocation-board.types';
import { AllocationBoardComponent } from './allocation-board.component';

const MEMBER_1_ID = 'member-jan';
const MEMBER_2_ID = 'member-ania';
const MEMBER_3_ID = 'member-ola';

const TWO_MEMBERS: readonly AllocationBoardMember[] = [
    { id: MEMBER_1_ID, name: 'Jan', colorHex: '#1976d2', shareBasisPoints: 6000 },
    { id: MEMBER_2_ID, name: 'Ania', colorHex: '#c2185b', shareBasisPoints: 4000 },
];

const THREE_MEMBERS: readonly AllocationBoardMember[] = [
    { id: MEMBER_1_ID, name: 'Jan', colorHex: '#1976d2', shareBasisPoints: 5000 },
    { id: MEMBER_2_ID, name: 'Ania', colorHex: '#c2185b', shareBasisPoints: 3000 },
    { id: MEMBER_3_ID, name: 'Ola', colorHex: '#2e7d32', shareBasisPoints: 2000 },
];

const STANDARD_PLAN: AllocationPlan = {
    totalCostCents: 700000,
    jointPoolTotalCents: 220000,
    memberAllocations: [
        {
            memberId: MEMBER_1_ID,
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
            ],
        },
        {
            memberId: MEMBER_2_ID,
            targetCents: 280000,
            directCents: 130000,
            jointDepositCents: 150000,
            bills: [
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
    balancingTransfers: [],
    usedGreedyFallback: false,
};

const OVERLOAD_PLAN: AllocationPlan = {
    ...STANDARD_PLAN,
    jointPoolTotalCents: 170000,
    memberAllocations: [
        {
            ...STANDARD_PLAN.memberAllocations[0],
            directCents: 450000,
            jointDepositCents: 0,
        },
        {
            ...STANDARD_PLAN.memberAllocations[1],
            directCents: 80000,
            jointDepositCents: 170000,
        },
    ],
    balancingTransfers: [
        {
            fromMemberId: MEMBER_2_ID,
            toMemberId: MEMBER_1_ID,
            amountCents: 30000,
        },
    ],
};

const THREE_MEMBER_PLAN: AllocationPlan = {
    totalCostCents: 100000,
    jointPoolTotalCents: 40000,
    memberAllocations: [
        {
            memberId: MEMBER_1_ID,
            targetCents: 50000,
            directCents: 30000,
            jointDepositCents: 20000,
            bills: [],
        },
        {
            memberId: MEMBER_2_ID,
            targetCents: 30000,
            directCents: 20000,
            jointDepositCents: 10000,
            bills: [],
        },
        {
            memberId: MEMBER_3_ID,
            targetCents: 20000,
            directCents: 10000,
            jointDepositCents: 10000,
            bills: [],
        },
    ],
    jointBills: [],
    balancingTransfers: [],
    usedGreedyFallback: false,
};

describe('AllocationBoardComponent', () => {
    let overlayContainer: Nullable<OverlayContainer> = null;

    afterEach(() => {
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        vi.restoreAllMocks();
    });

    async function setup(
        plan: AllocationPlan = STANDARD_PLAN,
        members: readonly AllocationBoardMember[] = TWO_MEMBERS,
    ) {
        TestBed.configureTestingModule({
            imports: [AllocationBoardComponent],
        });

        overlayContainer = TestBed.inject(OverlayContainer);

        const fixture: ComponentFixture<AllocationBoardComponent> =
            TestBed.createComponent(AllocationBoardComponent);

        fixture.componentRef.setInput('plan', plan);
        fixture.componentRef.setInput('members', members);
        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, container: overlayContainer.getContainerElement() };
    }

    it('renders all member columns and the joint column with bills, deposits, and percentages', async () => {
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

    it('renders three member columns plus joint column when three members are configured', async () => {
        const { fixture } = await setup(THREE_MEMBER_PLAN, THREE_MEMBERS);
        const el = fixture.nativeElement as HTMLElement;

        expect(
            queryRequired<HTMLElement>(el, '[data-testid="column-member-3"]').textContent,
        ).toContain('Ola płaci');
        expect(
            queryRequired<HTMLElement>(el, '[data-testid="column-joint"]').textContent,
        ).toContain('Wpłata Ola');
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

    it('forwards pinToMember, moveToJoint, and resetToAuto from member and joint columns', async () => {
        const { fixture, container } = await setup();
        const pinnedEvents: PinToMemberEvent[] = [];
        const jointEvents: string[] = [];
        const autoEvents: string[] = [];

        fixture.componentInstance.pinToMember.subscribe((event) => pinnedEvents.push(event));
        fixture.componentInstance.moveToJoint.subscribe((id) => jointEvents.push(id));
        fixture.componentInstance.resetToAuto.subscribe((id) => autoEvents.push(id));

        const memberTrigger = queryRequired<HTMLButtonElement>(
            fixture.nativeElement,
            'button[data-testid="bill-actions-mortgage"]',
        );

        memberTrigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            `button[data-testid="reassign-member-${MEMBER_2_ID}-mortgage"]`,
        ).click();
        await flushComponentUi(fixture);

        memberTrigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-joint-mortgage"]',
        ).click();
        await flushComponentUi(fixture);

        memberTrigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            'button[data-testid="reassign-auto-mortgage"]',
        ).click();
        await flushComponentUi(fixture);

        const jointTrigger = queryRequired<HTMLButtonElement>(
            fixture.nativeElement,
            'button[data-testid="bill-actions-groceries"]',
        );

        jointTrigger.click();
        await flushComponentUi(fixture);
        queryRequired<HTMLButtonElement>(
            container,
            `button[data-testid="reassign-member-${MEMBER_1_ID}-groceries"]`,
        ).click();
        await flushComponentUi(fixture);

        expect(pinnedEvents).toEqual([
            { obligationId: 'mortgage', memberId: MEMBER_2_ID },
            { obligationId: 'groceries', memberId: MEMBER_1_ID },
        ]);
        expect(jointEvents).toEqual(['mortgage']);
        expect(autoEvents).toEqual(['mortgage']);
    });

    it('renders the greedy fallback notice when usedGreedyFallback is true', async () => {
        const { fixture } = await setup({ ...STANDARD_PLAN, usedGreedyFallback: true });
        const text = normalizeWhitespace((fixture.nativeElement as HTMLElement).textContent ?? '');

        expect(text).toContain('Użyto przybliżonego podziału (ponad 18 automatycznych rachunków).');
    });
});
