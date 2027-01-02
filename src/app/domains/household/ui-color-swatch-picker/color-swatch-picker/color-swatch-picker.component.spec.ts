import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it } from 'vitest';
import { ColorSwatchPickerComponent } from './color-swatch-picker.component';

describe('ColorSwatchPickerComponent', () => {
    async function setup(selectedHex = MEMBER_COLOR_PALETTE[0].hex) {
        const fixture: ComponentFixture<ColorSwatchPickerComponent> = TestBed.createComponent(
            ColorSwatchPickerComponent,
        );

        fixture.componentRef.setInput('selectedHex', selectedHex);
        fixture.componentRef.setInput('groupLabel', 'Kolor osoby 1');
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders accessible radiogroup with the selected color checked', async () => {
        const fixture = await setup(MEMBER_COLOR_PALETTE[2].hex);
        const el = fixture.nativeElement as HTMLElement;
        const group = el.querySelector('[role="radiogroup"]');
        const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));

        expect(group?.getAttribute('aria-label')).toBe('Kolor osoby 1');
        expect(buttons).toHaveLength(MEMBER_COLOR_PALETTE.length);
        expect(buttons[2].getAttribute('aria-checked')).toBe('true');
        expect(buttons[0].getAttribute('aria-checked')).toBe('false');
        expect(buttons[2].getAttribute('aria-label')).toBe(MEMBER_COLOR_PALETTE[2].label);
    });

    it('emits colorSelected with clicked swatch hex', async () => {
        const fixture = await setup(MEMBER_COLOR_PALETTE[0].hex);
        const el = fixture.nativeElement as HTMLElement;
        let emitted: Nullable<string> = null;

        fixture.componentInstance.colorSelected.subscribe((hex) => {
            emitted = hex;
        });

        const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));

        buttons[3]?.click();

        expect(emitted).toBe(MEMBER_COLOR_PALETTE[3].hex);
    });
});
