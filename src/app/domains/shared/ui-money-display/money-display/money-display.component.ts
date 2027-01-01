import { Component, computed, input } from '@angular/core';
import { formatPln } from '../../util-money/format-pln/format-pln';
import { MoneyCents } from '../../util-money/money.types';
import { MoneyDisplayTone, ResolvedMoneyDisplayTone } from '../money-display.types';

@Component({
    selector: 'app-money-display',
    templateUrl: './money-display.component.html',
    styleUrl: './money-display.component.scss',
})
export class MoneyDisplayComponent {
    public readonly amountCents = input.required<MoneyCents>();
    public readonly tone = input<MoneyDisplayTone>('neutral');
    public readonly estimated = input(false);
    public readonly showSign = input(false);

    protected readonly normalizedCents = computed(() => {
        const value = this.amountCents();

        return value === 0 ? 0 : value;
    });

    protected readonly resolvedTone = computed(() => this.resolveTone());
    protected readonly formatted = computed(() => this.formatAmount());

    private resolveTone(): ResolvedMoneyDisplayTone {
        const currentTone = this.tone();

        if (currentTone !== 'auto') {
            return currentTone;
        }

        const cents = this.normalizedCents();

        if (cents > 0) {
            return 'positive';
        }

        if (cents < 0) {
            return 'negative';
        }

        return 'neutral';
    }

    private formatAmount(): string {
        const cents = this.normalizedCents();
        const estimatedPrefix = this.estimated() ? '~' : '';
        const signPrefix = this.showSign() && cents > 0 ? '+' : '';

        return `${estimatedPrefix}${signPrefix}${formatPln(cents)}`;
    }
}
