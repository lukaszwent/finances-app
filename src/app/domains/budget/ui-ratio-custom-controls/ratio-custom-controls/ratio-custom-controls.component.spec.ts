import { ComponentFixture, TestBed } from '@angular/core/testing';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it, vi } from 'vitest';
import { RatioSummaryMemberShare } from '../../ui-ratio-summary-bar/ratio-summary-bar.types';
import { RatioCustomControlsComponent } from './ratio-custom-controls.component';

describe('RatioCustomControlsComponent', () => {
    function setup(shares: readonly RatioSummaryMemberShare[]) {
        TestBed.configureTestingModule({ imports: [RatioCustomControlsComponent] });

        const fixture: ComponentFixture<RatioCustomControlsComponent> = TestBed.createComponent(
            RatioCustomControlsComponent,
        );

        fixture.componentRef.setInput('shares', shares);
        fixture.detectChanges();

        return { fixture, root: fixture.nativeElement as HTMLElement };
    }

    it('renders one slider for a 2-member household and emits rebalanced map', () => {
        const { fixture, root } = setup([
            { memberId: 'jan', name: 'Jan', colorHex: 'red', shareBasisPoints: 6_000 },
            { memberId: 'ania', name: 'Ania', colorHex: 'blue', shareBasisPoints: 4_000 },
        ]);
        const changeSpy = vi.fn();

        fixture.componentInstance.customSharesChange.subscribe(changeSpy);

        expect(root.querySelectorAll('input[type="range"]')).toHaveLength(1);

        const input = queryRequired<HTMLInputElement>(root, '[data-testid="ratio-custom-input-0"]');

        input.value = '55';
        input.dispatchEvent(new Event('change'));

        expect(changeSpy).toHaveBeenCalledWith({ jan: 5_500, ania: 4_500 });
    });

    it('renders one slider per member for 3+ members and rebalances remaining members', () => {
        const { fixture, root } = setup([
            { memberId: 'a', name: 'Jan', colorHex: 'red', shareBasisPoints: 4_000 },
            { memberId: 'b', name: 'Ania', colorHex: 'blue', shareBasisPoints: 3_000 },
            { memberId: 'c', name: 'Ola', colorHex: 'green', shareBasisPoints: 3_000 },
        ]);
        const changeSpy = vi.fn();

        fixture.componentInstance.customSharesChange.subscribe(changeSpy);

        expect(root.querySelectorAll('input[type="range"]')).toHaveLength(3);

        const input = queryRequired<HTMLInputElement>(root, '[data-testid="ratio-custom-input-0"]');

        input.value = '60';
        input.dispatchEvent(new Event('change'));

        expect(changeSpy).toHaveBeenCalledWith({ a: 6_000, b: 2_000, c: 2_000 });
    });
});
