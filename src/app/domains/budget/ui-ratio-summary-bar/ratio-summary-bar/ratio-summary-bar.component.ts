import { Component, computed, input, output } from '@angular/core';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { RatioCustomControlsComponent } from '../../ui-ratio-custom-controls/ratio-custom-controls/ratio-custom-controls.component';
import { formatBpsPercent } from '../../util-ratio/format-bps-percent/format-bps-percent';
import { CustomShareBasisPointsMap, RatioMode } from '../../util-ratio/ratio.types';
import { RatioSummaryMemberShare } from '../ratio-summary-bar.types';

@Component({
    selector: 'app-ratio-summary-bar',
    imports: [MatButtonToggle, MatButtonToggleGroup, MatIcon, RatioCustomControlsComponent],
    templateUrl: './ratio-summary-bar.component.html',
    styleUrl: './ratio-summary-bar.component.scss',
})
export class RatioSummaryBarComponent {
    public readonly shares = input.required<readonly RatioSummaryMemberShare[]>();
    public readonly isFallbackEqual = input(false);
    public readonly mode = input.required<RatioMode>();
    public readonly disabled = input(false);

    public readonly modeChange = output<RatioMode>();
    public readonly customSharesChange = output<CustomShareBasisPointsMap>();

    protected readonly shareViews = computed(() =>
        this.shares().map((share, index) => ({
            ...share,
            index,
            percentLabel: formatBpsPercent(share.shareBasisPoints),
        })),
    );
    protected readonly barAriaLabel = computed(() => {
        const summary = this.shareViews()
            .map((entry) => `${entry.name} ${entry.percentLabel}`)
            .join(', ');

        return `Podział kosztów: ${summary}`;
    });

    protected onModeChange(value: RatioMode): void {
        if (value === this.mode() || this.disabled()) {
            return;
        }

        this.modeChange.emit(value);
    }
}
