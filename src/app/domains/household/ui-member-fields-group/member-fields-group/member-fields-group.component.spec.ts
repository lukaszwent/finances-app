import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it } from 'vitest';
import { MemberFieldsGroupComponent } from './member-fields-group.component';

@Component({
    imports: [MemberFieldsGroupComponent],
    template: `
        <app-member-fields-group
            title="Osoba 1"
            [nameField]="nameForm"
            nameLabel="Imię osoby 1"
            nameTestId="member1-name"
            autocomplete="given-name"
            [selectedColorHex]="selectedColor()"
            colorGroupLabel="Kolor osoby 1"
            colorTestId="member1-colors"
            (colorSelected)="onColorSelected($event)"
        />
    `,
})
class TestHostComponent {
    public lastSelectedColor: Nullable<string> = null;
    protected readonly nameModel = signal('Jan');
    protected readonly nameForm = form(this.nameModel);
    protected readonly selectedColor = signal(MEMBER_COLOR_PALETTE[0].hex);

    public getName(): string {
        return this.nameModel();
    }

    protected onColorSelected(hex: string): void {
        this.lastSelectedColor = hex;
        this.selectedColor.set(hex);
    }
}

describe('MemberFieldsGroupComponent', () => {
    it('renders title, binds text field with testId, and emits selected color', async () => {
        const fixture: ComponentFixture<TestHostComponent> =
            TestBed.createComponent(TestHostComponent);

        fixture.detectChanges();
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;
        const heading = el.querySelector<HTMLHeadingElement>('.member-fields-group__title');
        const input = el.querySelector<HTMLInputElement>('input[data-testid="member1-name"]');
        const colorButtons = Array.from(
            el.querySelectorAll<HTMLButtonElement>('[data-testid="member1-colors"] button'),
        );

        expect(heading?.textContent?.trim()).toBe('Osoba 1');
        expect(input?.value).toBe('Jan');
        expect(input?.getAttribute('autocomplete')).toBe('given-name');
        expect(colorButtons.length).toBe(MEMBER_COLOR_PALETTE.length);

        input!.value = 'Ania';
        input!.dispatchEvent(new Event('input'));
        colorButtons[2]?.click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.getName()).toBe('Ania');
        expect(fixture.componentInstance.lastSelectedColor).toBe(MEMBER_COLOR_PALETTE[2].hex);
    });
});
