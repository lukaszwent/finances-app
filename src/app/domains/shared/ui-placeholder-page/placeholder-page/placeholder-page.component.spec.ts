import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PlaceholderPageComponent } from './placeholder-page.component';

describe('PlaceholderPageComponent', () => {
    it('renders the provided heading and description', async () => {
        const fixture: ComponentFixture<PlaceholderPageComponent> =
            TestBed.createComponent(PlaceholderPageComponent);

        fixture.componentRef.setInput('heading', 'Budżet');
        fixture.componentRef.setInput('description', 'Widok w przygotowaniu.');
        fixture.detectChanges();
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('h1')?.textContent).toBe('Budżet');
        expect(el.querySelector('p')?.textContent).toBe('Widok w przygotowaniu.');
    });
});
