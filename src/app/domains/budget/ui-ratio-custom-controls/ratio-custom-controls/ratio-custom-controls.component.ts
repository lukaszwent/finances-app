import { Component, computed, input, output } from '@angular/core';
import { RatioSummaryMemberShare } from '../../ui-ratio-summary-bar/ratio-summary-bar.types';
import { formatBpsPercent } from '../../util-ratio/format-bps-percent/format-bps-percent';
import { rebalanceCustomShareForMember } from '../../util-ratio/normalize-custom-shares/normalize-custom-shares';
import { CustomShareBasisPointsMap } from '../../util-ratio/ratio.types';

const BPS_PER_PERCENT = 100;
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;

@Component({
    selector: 'app-ratio-custom-controls',
    templateUrl: './ratio-custom-controls.component.html',
    styleUrl: './ratio-custom-controls.component.scss',
})
export class RatioCustomControlsComponent {
    public readonly shares = input.required<readonly RatioSummaryMemberShare[]>();
    public readonly disabled = input(false);

    public readonly customSharesChange = output<CustomShareBasisPointsMap>();

    protected readonly editableShares = computed(() => {
        const all = this.shares();
        const visible = all.length === 2 ? all.slice(0, 1) : all;

        return visible.map((share, index) => ({
            ...share,
            index,
            percentValue: Math.round(share.shareBasisPoints / BPS_PER_PERCENT),
            percentLabel: formatBpsPercent(share.shareBasisPoints),
            inputId: `custom-ratio-slider-${share.memberId}`,
        }));
    });

    protected onCustomPercentInput(changedMemberId: string, event: Event): void {
        if (this.disabled() || !(event.target instanceof HTMLInputElement)) {
            return;
        }

        const parsed = Number(event.target.value);

        if (!Number.isFinite(parsed)) {
            return;
        }

        const clampedPercent = Math.min(MAX_PERCENT, Math.max(MIN_PERCENT, Math.round(parsed)));
        const allShares = this.shares();
        const currentMap: Record<string, number> = {};

        for (const share of allShares) {
            currentMap[share.memberId] = share.shareBasisPoints;
        }

        const rebalanced = rebalanceCustomShareForMember(
            allShares.map((share) => share.memberId),
            currentMap,
            changedMemberId,
            clampedPercent * BPS_PER_PERCENT,
        );

        this.customSharesChange.emit(rebalanced);
    }
}
