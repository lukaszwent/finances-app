import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createMember } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it, vi } from 'vitest';
import { HouseholdRatioResult, RatioMode } from '../../util-ratio/ratio.types';
import { RatioSummaryBarComponent } from './ratio-summary-bar.component';

describe('RatioSummaryBarComponent', () => {
    const member1 = createMember({ id: 'm1', name: 'Jan', roleOrder: 1 });
    const member2 = createMember({ id: 'm2', name: 'Ania', colorHex: '#AD1457', roleOrder: 2 });

    function setup(ratio: HouseholdRatioResult, mode: RatioMode = 'BY_INCOME') {
        TestBed.configureTestingModule({
            imports: [RatioSummaryBarComponent],
        });

        const fixture: ComponentFixture<RatioSummaryBarComponent> =
            TestBed.createComponent(RatioSummaryBarComponent);

        fixture.componentRef.setInput('member1', member1);
        fixture.componentRef.setInput('member2', member2);
        fixture.componentRef.setInput('ratio', ratio);
        fixture.componentRef.setInput('mode', mode);
        fixture.detectChanges();

        return {
            fixture,
            root: fixture.nativeElement as HTMLElement,
        };
    }

    it('displays formatted member percentages and hides fallback notice when incomes exist', () => {
        const { root } = setup({
            weights: [0.6, 0.4],
            shareBps: [6_000, 4_000],
            totalIncomeCents: 1_500_000,
            isFallbackEqual: false,
        });

        expect(
            queryRequired<HTMLElement>(root, '[data-testid="ratio-member1-percent"]').textContent,
        ).toContain('60,00%');
        expect(
            queryRequired<HTMLElement>(root, '[data-testid="ratio-member2-percent"]').textContent,
        ).toContain('40,00%');
        expect(root.querySelector('[data-testid="ratio-fallback-notice"]')).toBeNull();
    });

    it('shows fallback notice when total income is 0', () => {
        const { root } = setup({
            weights: [0.5, 0.5],
            shareBps: [5_000, 5_000],
            totalIncomeCents: 0,
            isFallbackEqual: true,
        });

        expect(
            queryRequired<HTMLElement>(root, '[data-testid="ratio-fallback-notice"]').textContent,
        ).toContain('Brak dochodów w tym miesiącu');
    });

    it('emits modeChange and customShareChange from toggle and custom controls', () => {
        const { fixture, root } = setup(
            {
                weights: [0.6, 0.4],
                shareBps: [6_000, 4_000],
                totalIncomeCents: 1_500_000,
                isFallbackEqual: false,
            },
            'BY_INCOME',
        );
        const modeSpy = vi.fn();
        const customShareSpy = vi.fn();

        fixture.componentInstance.modeChange.subscribe(modeSpy);
        fixture.componentInstance.customShareChange.subscribe(customShareSpy);

        queryRequired<HTMLButtonElement>(root, '[data-testid="ratio-mode-custom"] button').click();
        expect(modeSpy).toHaveBeenCalledWith('CUSTOM');

        fixture.componentRef.setInput('mode', 'CUSTOM');
        fixture.detectChanges();

        const input = queryRequired<HTMLInputElement>(root, '[data-testid="ratio-custom-input"]');

        input.value = '55';
        input.dispatchEvent(new Event('change'));
        expect(customShareSpy).toHaveBeenCalledWith(5_500);
    });
});
