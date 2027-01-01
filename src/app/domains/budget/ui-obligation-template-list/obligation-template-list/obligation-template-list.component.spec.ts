import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    createCategory,
    createMember,
    createPaymentDestination,
} from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ObligationTemplate } from '../../data/obligation-template.model';
import { ObligationTemplateListComponent } from './obligation-template-list.component';

const SAMPLE_TEMPLATES: readonly ObligationTemplate[] = [
    {
        id: 'tpl-elec',
        createdAt: 1_000,
        updatedAt: 1_000,
        deletedAt: null,
        name: 'Prąd PGE',
        categoryId: 'cat-utilities',
        kind: 'VARIABLE_BILL',
        defaultAmountCents: 35_000,
        dueDayOfMonth: 20,
        paymentDestinationId: 'dest-pge',
        payerAssignmentMode: 'PINNED_MEMBER',
        pinnedMemberId: 'm-1',
        billingCycle: 'BIMONTHLY',
        variableStrategy: 'ESTIMATE_THEN_ACTUAL',
        isActive: true,
        activeFromMonth: '2026-01',
    },
];

describe('ObligationTemplateListComponent', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup(templates: readonly ObligationTemplate[] = SAMPLE_TEMPLATES): Promise<{
        fixture: ComponentFixture<ObligationTemplateListComponent>;
        edited: ObligationTemplate[];
        deleted: ObligationTemplate[];
    }> {
        await TestBed.configureTestingModule({
            imports: [ObligationTemplateListComponent],
        }).compileComponents();

        const fixture = TestBed.createComponent(ObligationTemplateListComponent);
        const edited: ObligationTemplate[] = [];
        const deleted: ObligationTemplate[] = [];

        fixture.componentInstance.editRequested.subscribe((item) => edited.push(item));
        fixture.componentInstance.deleteRequested.subscribe((item) => deleted.push(item));
        fixture.componentRef.setInput('templates', templates);
        fixture.componentRef.setInput('categories', [
            createCategory({ id: 'cat-utilities', name: 'Media' }),
        ]);
        fixture.componentRef.setInput('destinations', [
            createPaymentDestination({ id: 'dest-pge', name: 'PGE Obrót' }),
        ]);
        fixture.componentRef.setInput('members', [createMember({ id: 'm-1', name: 'Jan' })]);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        return { fixture, edited, deleted };
    }

    it('renders empty state when there are no templates', async () => {
        const { fixture } = await setup([]);
        const empty = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="templates-empty"]',
        );

        expect(empty.textContent).toContain('Brak szablonów zobowiązań');
    });

    it('renders badges, metadata, formatted amount, and emits edit/delete events', async () => {
        const { fixture, edited, deleted } = await setup();
        const row = queryRequired<HTMLElement>(
            fixture.nativeElement,
            '[data-testid="template-row-tpl-elec"]',
        );
        const text = normalizeWhitespace(row.textContent ?? '');

        expect(text).toContain('Prąd PGE');
        expect(text).toContain('Rachunek zmienny');
        expect(text).toContain('Dwumiesięczny');
        expect(text).toContain('Szacunek -> faktura');
        expect(text).toContain('Media');
        expect(text).toContain('PGE Obrót');
        expect(text).toContain('Dzień 20');
        expect(text).toContain('Jan');
        expect(text).toContain('350,00 zł');

        queryRequired<HTMLButtonElement>(
            row,
            'button[data-testid="edit-template-tpl-elec"]',
        ).click();
        queryRequired<HTMLButtonElement>(
            row,
            'button[data-testid="delete-template-tpl-elec"]',
        ).click();

        expect(edited.map((item) => item.id)).toEqual(['tpl-elec']);
        expect(deleted.map((item) => item.id)).toEqual(['tpl-elec']);
    });
});
