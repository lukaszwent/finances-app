import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import {
    normalizeWhitespace,
    queryRequired,
} from '../../util-testing/dom-test-helpers/dom-test-helpers';
import { MoneyDisplayTone } from '../money-display.types';
import { MoneyDisplayComponent } from './money-display.component';

interface FormatCase {
    label: string;
    amountCents: number;
    estimated?: boolean;
    showSign?: boolean;
    expected: string;
}

interface ToneCase {
    label: string;
    amountCents: number;
    tone?: MoneyDisplayTone;
    expected: string;
}

describe('MoneyDisplayComponent', () => {
    async function setup(options: {
        amountCents: number;
        tone?: MoneyDisplayTone;
        estimated?: boolean;
        showSign?: boolean;
    }) {
        const fixture: ComponentFixture<MoneyDisplayComponent> =
            TestBed.createComponent(MoneyDisplayComponent);

        fixture.componentRef.setInput('amountCents', options.amountCents);

        if (options.tone !== undefined) {
            fixture.componentRef.setInput('tone', options.tone);
        }

        if (options.estimated !== undefined) {
            fixture.componentRef.setInput('estimated', options.estimated);
        }

        if (options.showSign !== undefined) {
            fixture.componentRef.setInput('showSign', options.showSign);
        }

        await fixture.whenStable();

        return fixture;
    }

    it.each<FormatCase>([
        { label: 'positive amount', amountCents: 12345, expected: '123,45 zł' },
        { label: 'negative amount', amountCents: -4250, expected: '-42,50 zł' },
        { label: 'negative zero normalized to zero', amountCents: -0, expected: '0,00 zł' },
        {
            label: 'estimated positive amount',
            amountCents: 10000,
            estimated: true,
            expected: '~100,00 zł',
        },
        {
            label: 'estimated negative amount',
            amountCents: -10000,
            estimated: true,
            expected: '~-100,00 zł',
        },
        {
            label: 'signed positive amount',
            amountCents: 10000,
            showSign: true,
            expected: '+100,00 zł',
        },
        { label: 'signed zero amount', amountCents: 0, showSign: true, expected: '0,00 zł' },
        {
            label: 'signed negative amount',
            amountCents: -10000,
            showSign: true,
            expected: '-100,00 zł',
        },
        {
            label: 'estimated signed positive amount',
            amountCents: 10000,
            estimated: true,
            showSign: true,
            expected: '~+100,00 zł',
        },
    ])('formats $label as "$expected"', async ({ amountCents, estimated, showSign, expected }) => {
        const fixture = await setup({ amountCents, estimated, showSign });
        const el = fixture.nativeElement as HTMLElement;

        expect(normalizeWhitespace(el.textContent ?? '')).toBe(expected);
    });

    it.each<ToneCase>([
        { label: 'default tone for positive amount', amountCents: 100, expected: 'neutral' },
        {
            label: 'explicit positive tone on negative amount',
            amountCents: -100,
            tone: 'positive',
            expected: 'positive',
        },
        {
            label: 'explicit negative tone on positive amount',
            amountCents: 100,
            tone: 'negative',
            expected: 'negative',
        },
        {
            label: 'auto tone for positive amount',
            amountCents: 100,
            tone: 'auto',
            expected: 'positive',
        },
        {
            label: 'auto tone for negative amount',
            amountCents: -100,
            tone: 'auto',
            expected: 'negative',
        },
        { label: 'auto tone for zero', amountCents: 0, tone: 'auto', expected: 'neutral' },
        {
            label: 'auto tone for negative zero',
            amountCents: -0,
            tone: 'auto',
            expected: 'neutral',
        },
    ])('resolves $label as "$expected"', async ({ amountCents, tone, expected }) => {
        const fixture = await setup({ amountCents, tone });
        const toned = queryRequired<HTMLElement>(fixture.nativeElement, '[data-tone]');

        expect(toned.getAttribute('data-tone')).toBe(expected);
    });
});
