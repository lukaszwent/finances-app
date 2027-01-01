import { describe, expect, it, vi } from 'vitest';
import {
    flushComponentUi,
    normalizeWhitespace,
    queryRequired,
    setInputValue,
} from './dom-test-helpers';

describe('dom-test-helpers', () => {
    describe('setInputValue', () => {
        it('sets the input value and dispatches input and blur events', () => {
            const input = document.createElement('input');
            const events: string[] = [];

            input.addEventListener('input', () => events.push('input'));
            input.addEventListener('blur', () => events.push('blur'));

            setInputValue(input, 'Wspólnota');

            expect(input.value).toBe('Wspólnota');
            expect(events).toEqual(['input', 'blur']);
        });
    });

    describe('flushComponentUi', () => {
        it('runs change detection before and after waiting for stability', async () => {
            const order: string[] = [];
            const fixture = {
                detectChanges: vi.fn(() => {
                    order.push('detectChanges');
                }),
                whenStable: vi.fn(async () => {
                    order.push('whenStable');
                }),
            };

            await flushComponentUi(fixture);

            expect(order).toEqual(['detectChanges', 'whenStable', 'detectChanges']);
        });
    });

    describe('queryRequired', () => {
        it('returns the matching element when present', () => {
            const container = document.createElement('div');
            const button = document.createElement('button');

            button.setAttribute('data-testid', 'submit');
            container.appendChild(button);

            expect(queryRequired<HTMLButtonElement>(container, '[data-testid="submit"]')).toBe(
                button,
            );
        });

        it('throws a descriptive error when no element matches', () => {
            const container = document.createElement('div');

            expect(() => queryRequired(container, '[data-testid="missing"]')).toThrow(
                'Expected element matching selector "[data-testid="missing"]" to exist.',
            );
        });
    });

    describe('normalizeWhitespace', () => {
        it('replaces non-breaking and narrow non-breaking spaces and trims edges', () => {
            expect(normalizeWhitespace('  1\u00A0234,56\u202Fzł  ')).toBe('1 234,56 zł');
        });
    });
});
