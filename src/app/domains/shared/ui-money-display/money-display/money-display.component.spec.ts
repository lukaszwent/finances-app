import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MoneyDisplayTone } from '../money-display.types';
import { MoneyDisplayComponent } from './money-display.component';

describe('MoneyDisplayComponent', () => {
    const normalizeText = (element: HTMLElement): string =>
        (element.textContent ?? '').replace(/[\u00A0\u202F]/g, ' ').trim();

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

    it('formats cent amounts as PLN and normalizes negative zero', async () => {
        const positive: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: 12345,
        });
        const negative: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: -4250,
        });
        const negativeZero: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: -0,
        });

        expect(normalizeText(positive.nativeElement as HTMLElement)).toBe('123,45 zł');
        expect(normalizeText(negative.nativeElement as HTMLElement)).toBe('-42,50 zł');
        expect(normalizeText(negativeZero.nativeElement as HTMLElement)).toBe('0,00 zł');
    });

    it('adds ~ prefix when estimated and + prefix when showSign is true for positive amounts', async () => {
        const estimatedPos: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: 10000,
            estimated: true,
        });
        const estimatedNeg: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: -10000,
            estimated: true,
        });
        const signedPos: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: 10000,
            showSign: true,
        });
        const signedZero: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: 0,
            showSign: true,
        });
        const signedNeg: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: -10000,
            showSign: true,
        });
        const estimatedSignedPos: ComponentFixture<MoneyDisplayComponent> = await setup({
            amountCents: 10000,
            estimated: true,
            showSign: true,
        });

        expect(normalizeText(estimatedPos.nativeElement as HTMLElement)).toBe('~100,00 zł');
        expect(normalizeText(estimatedNeg.nativeElement as HTMLElement)).toBe('~-100,00 zł');
        expect(normalizeText(signedPos.nativeElement as HTMLElement)).toBe('+100,00 zł');
        expect(normalizeText(signedZero.nativeElement as HTMLElement)).toBe('0,00 zł');
        expect(normalizeText(signedNeg.nativeElement as HTMLElement)).toBe('-100,00 zł');
        expect(normalizeText(estimatedSignedPos.nativeElement as HTMLElement)).toBe('~+100,00 zł');
    });

    it('resolves explicit tone and auto tone (with zero and -0 staying neutral)', async () => {
        const getTone = (fixture: { nativeElement: unknown }): string | null =>
            (fixture.nativeElement as HTMLElement)
                .querySelector('[data-tone]')
                ?.getAttribute('data-tone') ?? null;

        expect(getTone(await setup({ amountCents: 100 }))).toBe('neutral');
        expect(getTone(await setup({ amountCents: -100, tone: 'positive' }))).toBe('positive');
        expect(getTone(await setup({ amountCents: 100, tone: 'negative' }))).toBe('negative');
        expect(getTone(await setup({ amountCents: 100, tone: 'auto' }))).toBe('positive');
        expect(getTone(await setup({ amountCents: -100, tone: 'auto' }))).toBe('negative');
        expect(getTone(await setup({ amountCents: 0, tone: 'auto' }))).toBe('neutral');
        expect(getTone(await setup({ amountCents: -0, tone: 'auto' }))).toBe('neutral');
    });
});
