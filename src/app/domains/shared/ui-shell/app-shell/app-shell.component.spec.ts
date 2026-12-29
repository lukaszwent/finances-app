import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { YearMonth } from '../../util-date/year-month.types';
import { NavItem } from '../app-shell.model';
import { AppShellComponent } from './app-shell.component';

const NAV_ITEMS: readonly NavItem[] = [
    { label: 'Pulpit', route: '/dashboard', icon: 'dashboard', showInBottomNav: true },
    { label: 'Budżet', route: '/budget', icon: 'pie_chart', showInBottomNav: true },
    { label: 'Harmonogram', route: '/schedule', icon: 'calendar_month', showInBottomNav: true },
    { label: 'Rozliczenia', route: '/tricount', icon: 'balance', showInBottomNav: true },
    { label: 'Dom', route: '/household', icon: 'home', showInBottomNav: true },
    { label: 'Ustawienia', route: '/settings', icon: 'settings', showInBottomNav: false },
];

@Component({
    imports: [AppShellComponent],
    template: `
        <app-shell
            [isMobile]="isMobile"
            appTitle="Finanse"
            [navItems]="navItems"
            [activeMonth]="activeMonth"
            [isCurrentMonth]="isCurrentMonth"
            [storageState]="storageState"
            (previousMonth)="previousCount = previousCount + 1"
            (nextMonth)="nextCount = nextCount + 1"
            (resetMonth)="resetCount = resetCount + 1"
            (retryStoragePersistence)="retryCount = retryCount + 1"
        >
            <p class="projected-page">Treść strony</p>
        </app-shell>
    `,
})
class TestHostComponent {
    public isMobile: boolean = false;
    public navItems: readonly NavItem[] = NAV_ITEMS;
    public activeMonth: YearMonth = '2026-12';
    public isCurrentMonth: boolean = true;
    public storageState: StoragePersistenceState = {
        status: 'success',
        persisted: true,
        supported: true,
    };
    public previousCount: number = 0;
    public nextCount: number = 0;
    public resetCount: number = 0;
    public retryCount: number = 0;
}

describe('AppShellComponent', () => {
    async function setup(overrides: Partial<TestHostComponent> = {}) {
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [provideRouter([])],
        });

        const fixture: ComponentFixture<TestHostComponent> =
            TestBed.createComponent(TestHostComponent);

        Object.assign(fixture.componentInstance, overrides);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders desktop sidebar with title, all 6 links, and projected content when not mobile', async () => {
        const fixture: ComponentFixture<TestHostComponent> = await setup({ isMobile: false });
        const el: HTMLElement = fixture.nativeElement as HTMLElement;
        const sidebar: Element | null = el.querySelector('mat-sidenav');
        const sidebarLinks: NodeListOf<HTMLAnchorElement> | never[] =
            sidebar?.querySelectorAll('a') ?? [];

        expect(sidebar).not.toBeNull();
        expect(sidebar?.textContent).toContain('Finanse');
        expect(sidebarLinks.length).toBe(6);
        expect(el.querySelector('nav.bottom-nav')).toBeNull();
        expect(el.querySelector('a[aria-label="Ustawienia"]')).toBeNull();
        expect(el.querySelector('.projected-page')?.textContent).toContain('Treść strony');
    });

    it('renders mobile bottom navigation with 5 primary links and a top settings link when mobile', async () => {
        const fixture: ComponentFixture<TestHostComponent> = await setup({ isMobile: true });
        const el: HTMLElement = fixture.nativeElement as HTMLElement;
        const bottomNav: Element | null = el.querySelector('nav.bottom-nav');
        const bottomLinks: NodeListOf<HTMLAnchorElement> | never[] =
            bottomNav?.querySelectorAll('a') ?? [];
        const settingsLink: Element | null = el.querySelector('a[aria-label="Ustawienia"]');

        expect(el.querySelector('mat-sidenav')).toBeNull();
        expect(bottomNav).not.toBeNull();
        expect(bottomLinks.length).toBe(5);
        expect(bottomNav?.textContent).toContain('Rozliczenia');
        expect(bottomNav?.textContent).not.toContain('Ustawienia');
        expect(settingsLink?.getAttribute('href')).toBe('/settings');
    });

    it('renders month picker in toolbar and forwards previous, next, and reset events', async () => {
        const fixture: ComponentFixture<TestHostComponent> = await setup({
            activeMonth: '2026-10',
            isCurrentMonth: false,
        });
        const element: HTMLElement = fixture.nativeElement as HTMLElement;
        const toolbar: Element | null = element.querySelector('mat-toolbar');

        expect(toolbar?.textContent).toContain('Październik 2026');

        toolbar
            ?.querySelector<HTMLButtonElement>('button[aria-label="Poprzedni miesiąc"]')
            ?.click();
        toolbar?.querySelector<HTMLButtonElement>('button[aria-label="Następny miesiąc"]')?.click();
        toolbar
            ?.querySelector<HTMLButtonElement>('button[aria-label="Wróć do bieżącego miesiąca"]')
            ?.click();

        expect(fixture.componentInstance.previousCount).toBe(1);
        expect(fixture.componentInstance.nextCount).toBe(1);
        expect(fixture.componentInstance.resetCount).toBe(1);
    });

    it('renders storage persistence status in desktop sidebar footer and emits retry when applicable', async () => {
        const persisted: ComponentFixture<TestHostComponent> = await setup({
            storageState: { status: 'success', persisted: true, supported: true },
        });
        const persistedFooter: Element | null = (
            persisted.nativeElement as HTMLElement
        ).querySelector('.app-shell__storage-footer');

        expect(persistedFooter?.textContent).toContain('Zapis trwały aktywny');
        expect(persistedFooter?.querySelector('button')).toBeNull();
        TestBed.resetTestingModule();

        const temporary: ComponentFixture<TestHostComponent> = await setup({
            storageState: { status: 'success', persisted: false, supported: true },
        });
        const tempButton: HTMLButtonElement | null = (
            temporary.nativeElement as HTMLElement
        ).querySelector<HTMLButtonElement>('.app-shell__storage-footer button');

        expect(tempButton).not.toBeNull();
        expect(tempButton?.textContent).toContain('ponów');
        tempButton?.click();
        expect(temporary.componentInstance.retryCount).toBe(1);
        TestBed.resetTestingModule();

        const errored: ComponentFixture<TestHostComponent> = await setup({
            storageState: { status: 'error', message: 'Denied' },
        });
        const errButton: HTMLButtonElement | null = (
            errored.nativeElement as HTMLElement
        ).querySelector<HTMLButtonElement>('.app-shell__storage-footer button');

        expect(errButton).not.toBeNull();
        errButton?.click();
        expect(errored.componentInstance.retryCount).toBe(1);
        TestBed.resetTestingModule();

        const unsupported: ComponentFixture<TestHostComponent> = await setup({
            storageState: { status: 'success', persisted: false, supported: false },
        });
        const unsupportedFooter: Element | null = (
            unsupported.nativeElement as HTMLElement
        ).querySelector('.app-shell__storage-footer');

        expect(unsupportedFooter?.textContent).toContain('Brak wsparcia');
        expect(unsupportedFooter?.querySelector('button')).toBeNull();
        TestBed.resetTestingModule();

        const mobile: ComponentFixture<TestHostComponent> = await setup({
            isMobile: true,
            storageState: { status: 'success', persisted: false, supported: true },
        });

        expect(
            (mobile.nativeElement as HTMLElement).querySelector('.app-shell__storage-footer'),
        ).toBeNull();
    });
});
