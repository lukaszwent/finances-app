import { ComponentFixture, TestBed } from '@angular/core/testing';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it, vi } from 'vitest';
import { RatioMode } from '../../util-ratio/ratio.types';
import { RatioSummaryMemberShare } from '../ratio-summary-bar.types';
import { RatioSummaryBarComponent } from './ratio-summary-bar.component';

const TWO_MEMBER_SHARES: readonly RatioSummaryMemberShare[] = [
    { memberId: 'm1', name: 'Jan', colorHex: 'red', shareBasisPoints: 6_000 },
    { memberId: 'm2', name: 'Ania', colorHex: 'blue', shareBasisPoints: 4_000 },
];

describe('RatioSummaryBarComponent', () => {
    function setup(
        shares: readonly RatioSummaryMemberShare[],
        mode: RatioMode = 'BY_INCOME',
        isFallbackEqual = false,
    ) {
        TestBed.configureTestingModule({
            imports: [RatioSummaryBarComponent],
        });

        const fixture: ComponentFixture<RatioSummaryBarComponent> =
            TestBed.createComponent(RatioSummaryBarComponent);

        fixture.componentRef.setInput('shares', shares);
        fixture.componentRef.setInput('mode', mode);
        fixture.componentRef.setInput('isFallbackEqual', isFallbackEqual);
        fixture.detectChanges();

        return {
            fixture,
            root: fixture.nativeElement as HTMLElement,
        };
    }

    it('renders formatted percentages for any number of members without fallback notice', () => {
        const { root } = setup([
            { memberId: 'm1', name: 'Jan', colorHex: 'red', shareBasisPoints: 5_000 },
            { memberId: 'm2', name: 'Ania', colorHex: 'blue', shareBasisPoints: 3_000 },
            { memberId: 'm3', name: 'Ola', colorHex: 'green', shareBasisPoints: 2_000 },
        ]);

        expect(
            queryRequired<HTMLElement>(root, '[data-testid="ratio-member-percent-0"]').textContent,
        ).toContain('50,00%');
        expect(
            queryRequired<HTMLElement>(root, '[data-testid="ratio-member-percent-1"]').textContent,
        ).toContain('30,00%');
        expect(
            queryRequired<HTMLElement>(root, '[data-testid="ratio-member-percent-2"]').textContent,
        ).toContain('20,00%');
        expect(root.querySelector('[data-testid="ratio-fallback-notice"]')).toBeNull();
    });

    it('shows fallback notice when isFallbackEqual is true', () => {
        const { root } = setup(
            [
                { memberId: 'm1', name: 'Jan', colorHex: 'red', shareBasisPoints: 5_000 },
                { memberId: 'm2', name: 'Ania', colorHex: 'blue', shareBasisPoints: 5_000 },
            ],
            'BY_INCOME',
            true,
        );

        expect(root.querySelector('[data-testid="ratio-fallback-notice"]')).not.toBeNull();
    });

    it('emits mode changes and delegates custom share controls when mode is CUSTOM', () => {
        const { fixture, root } = setup(TWO_MEMBER_SHARES, 'CUSTOM');
        const modeSpy = vi.fn();
        const shareSpy = vi.fn();

        fixture.componentInstance.modeChange.subscribe(modeSpy);
        fixture.componentInstance.customSharesChange.subscribe(shareSpy);

        queryRequired<HTMLButtonElement>(
            root,
            '[data-testid="ratio-mode-by-income"] button',
        ).click();
        expect(modeSpy).toHaveBeenCalledWith('BY_INCOME');

        const input = queryRequired<HTMLInputElement>(root, '[data-testid="ratio-custom-input-0"]');

        input.value = '55';
        input.dispatchEvent(new Event('change'));
        expect(shareSpy).toHaveBeenCalledWith({ m1: 5_500, m2: 4_500 });
    });
});
