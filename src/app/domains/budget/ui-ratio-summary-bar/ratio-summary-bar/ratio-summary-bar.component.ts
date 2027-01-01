import { Component, computed, input, output } from '@angular/core';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { Member } from '@finances-app/shared/data/member.model';
import { formatBpsPercent } from '../../util-ratio/format-bps-percent/format-bps-percent';
import { HouseholdRatioResult, RatioMode } from '../../util-ratio/ratio.types';

const BPS_PER_PERCENT = 100;
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;

@Component({
    selector: 'app-ratio-summary-bar',
    imports: [MatButtonToggle, MatButtonToggleGroup, MatIcon],
    templateUrl: './ratio-summary-bar.component.html',
    styleUrl: './ratio-summary-bar.component.scss',
})
export class RatioSummaryBarComponent {
    public readonly member1 = input.required<Member>();
    public readonly member2 = input.required<Member>();
    public readonly ratio = input.required<HouseholdRatioResult>();
    public readonly mode = input.required<RatioMode>();
    public readonly disabled = input(false);

    public readonly modeChange = output<RatioMode>();
    public readonly customShareChange = output<number>();

    protected readonly member1PercentLabel = computed(() =>
        formatBpsPercent(this.ratio().shareBps[0]),
    );
    protected readonly member2PercentLabel = computed(() =>
        formatBpsPercent(this.ratio().shareBps[1]),
    );
    protected readonly member1SharePercent = computed(() =>
        Math.round(this.ratio().shareBps[0] / BPS_PER_PERCENT),
    );
    protected readonly barAriaLabel = computed(
        () =>
            `Podział kosztów: ${this.member1().name} ${this.member1PercentLabel()}, ` +
            `${this.member2().name} ${this.member2PercentLabel()}`,
    );

    protected onModeChange(value: RatioMode): void {
        if (value === this.mode() || this.disabled()) {
            return;
        }

        this.modeChange.emit(value);
    }

    protected onCustomPercentInput(event: Event): void {
        if (this.disabled()) {
            return;
        }

        if (!(event.target instanceof HTMLInputElement)) {
            return;
        }

        const parsed = Number(event.target.value);

        if (!Number.isFinite(parsed)) {
            return;
        }

        const clampedPercent = Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, Math.round(parsed)));

        this.customShareChange.emit(clampedPercent * BPS_PER_PERCENT);
    }
}
