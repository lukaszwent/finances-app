import { Component, computed, input, InputSignal, Signal } from '@angular/core';
import { formatPln } from '../../util-money/format-pln/format-pln';
import { MoneyCents } from '../../util-money/money.types';
import { MoneyDisplayTone, ResolvedMoneyDisplayTone } from '../money-display.types';

@Component({
    selector: 'app-money-display',
    templateUrl: './money-display.component.html',
    styleUrl: './money-display.component.scss',
})
export class MoneyDisplayComponent {
    public readonly amountCents: InputSignal<MoneyCents> = input.required<MoneyCents>();
    public readonly tone: InputSignal<MoneyDisplayTone> = input<MoneyDisplayTone>('neutral');
    public readonly estimated: InputSignal<boolean> = input(false);
    public readonly showSign: InputSignal<boolean> = input(false);

    protected readonly normalizedCents: Signal<MoneyCents> = computed((): MoneyCents => {
        const value: MoneyCents = this.amountCents();

        return value === 0 ? 0 : value;
    });

    protected readonly resolvedTone: Signal<ResolvedMoneyDisplayTone> = computed(
        (): ResolvedMoneyDisplayTone => this.resolveTone(),
    );

    protected readonly formatted: Signal<string> = computed((): string => this.formatAmount());

    private resolveTone(): ResolvedMoneyDisplayTone {
        const currentTone: MoneyDisplayTone = this.tone();

        if (currentTone !== 'auto') {
            return currentTone;
        }

        const cents: MoneyCents = this.normalizedCents();

        if (cents > 0) {
            return 'positive';
        }

        if (cents < 0) {
            return 'negative';
        }

        return 'neutral';
    }

    private formatAmount(): string {
        const cents: MoneyCents = this.normalizedCents();
        const estimatedPrefix: string = this.estimated() ? '~' : '';
        const signPrefix: string = this.showSign() && cents > 0 ? '+' : '';

        return `${estimatedPrefix}${signPrefix}${formatPln(cents)}`;
    }
}
