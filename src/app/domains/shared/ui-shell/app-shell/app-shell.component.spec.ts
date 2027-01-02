import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { YearMonth } from '../../util-date/year-month.types';
import { queryRequired } from '../../util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '../../util-types/nullability.types';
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
            <p data-testid="projected-page">Treść strony</p>
        </app-shell>
    `,
})
class TestHostComponent {
    public isMobile = false;
    public navItems: readonly NavItem[] = NAV_ITEMS;
    public activeMonth: YearMonth = '2026-12';
    public isCurrentMonth = true;
    public storageState: StoragePersistenceState = {
        status: 'success',
        persisted: true,
        supported: true,
    };
    public previousCount = 0;
    public nextCount = 0;
    public resetCount = 0;
    public retryCount = 0;
}

class AppShellPageObject {
    private readonly root: HTMLElement;

    constructor(fixture: ComponentFixture<TestHostComponent>) {
        this.root = fixture.nativeElement as HTMLElement;
    }

    public get sidebar(): Nullable<HTMLElement> {
        return this.root.querySelector<HTMLElement>('mat-sidenav');
    }

    public get mainNavLinks(): HTMLAnchorElement[] {
        const nav = this.root.querySelector<HTMLElement>('nav[aria-label="Nawigacja główna"]');

        return nav ? Array.from(nav.querySelectorAll<HTMLAnchorElement>('a')) : [];
    }

    public get bottomNav(): Nullable<HTMLElement> {
        return this.root.querySelector<HTMLElement>('nav[aria-label="Dolna nawigacja"]');
    }

    public get bottomNavLinks(): HTMLAnchorElement[] {
        return this.bottomNav
            ? Array.from(this.bottomNav.querySelectorAll<HTMLAnchorElement>('a'))
            : [];
    }

    public get settingsLink(): Nullable<HTMLAnchorElement> {
        return this.root.querySelector<HTMLAnchorElement>('a[aria-label="Ustawienia"]');
    }

    public get toolbar(): HTMLElement {
        return queryRequired<HTMLElement>(this.root, 'mat-toolbar');
    }

    public get projectedPage(): HTMLElement {
        return queryRequired<HTMLElement>(this.root, '[data-testid="projected-page"]');
    }

    public get storageStatusFooter(): Nullable<HTMLElement> {
        return this.root.querySelector<HTMLElement>('mat-sidenav [aria-live="polite"]');
    }

    public get storageRetryButton(): Nullable<HTMLButtonElement> {
        return this.storageStatusFooter?.querySelector<HTMLButtonElement>('button') ?? null;
    }

    public clickPreviousMonth(): void {
        queryRequired<HTMLButtonElement>(
            this.toolbar,
            'button[aria-label="Poprzedni miesiąc"]',
        ).click();
    }

    public clickNextMonth(): void {
        queryRequired<HTMLButtonElement>(
            this.toolbar,
            'button[aria-label="Następny miesiąc"]',
        ).click();
    }

    public clickResetMonth(): void {
        queryRequired<HTMLButtonElement>(
            this.toolbar,
            'button[aria-label="Wróć do bieżącego miesiąca"]',
        ).click();
    }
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

        return { fixture, page: new AppShellPageObject(fixture) };
    }

    it('renders desktop sidebar with title, all 6 links, and projected content when not mobile', async () => {
        const { page } = await setup({ isMobile: false });

        expect(page.sidebar).not.toBeNull();
        expect(page.sidebar?.textContent).toContain('Finanse');
        expect(page.mainNavLinks).toHaveLength(6);
        expect(page.bottomNav).toBeNull();
        expect(page.settingsLink).toBeNull();
        expect(page.projectedPage.textContent).toContain('Treść strony');
    });

    it('renders mobile bottom navigation with 5 primary links and a top settings link when mobile', async () => {
        const { page } = await setup({ isMobile: true });

        expect(page.sidebar).toBeNull();
        expect(page.bottomNav).not.toBeNull();
        expect(page.bottomNavLinks).toHaveLength(5);
        expect(page.bottomNav?.textContent).toContain('Rozliczenia');
        expect(page.bottomNav?.textContent).not.toContain('Ustawienia');
        expect(page.settingsLink?.getAttribute('href')).toBe('/settings');
    });

    it('renders month picker in toolbar and forwards previous, next, and reset events', async () => {
        const { fixture, page } = await setup({
            activeMonth: '2026-10',
            isCurrentMonth: false,
        });

        expect(page.toolbar.textContent).toContain('Październik 2026');

        page.clickPreviousMonth();
        page.clickNextMonth();
        page.clickResetMonth();

        expect(fixture.componentInstance.previousCount).toBe(1);
        expect(fixture.componentInstance.nextCount).toBe(1);
        expect(fixture.componentInstance.resetCount).toBe(1);
    });

    it('shows passive persisted status in desktop sidebar footer when storage is persisted', async () => {
        const { page } = await setup({
            storageState: { status: 'success', persisted: true, supported: true },
        });

        expect(page.storageStatusFooter?.textContent).toContain('Zapis trwały aktywny');
        expect(page.storageRetryButton).toBeNull();
    });

    it('emits retry when storage persistence is temporary and user clicks retry in sidebar footer', async () => {
        const { fixture, page } = await setup({
            storageState: { status: 'success', persisted: false, supported: true },
        });

        expect(page.storageRetryButton?.textContent).toContain('ponów');
        page.storageRetryButton?.click();

        expect(fixture.componentInstance.retryCount).toBe(1);
    });

    it('emits retry when storage persistence fails and user clicks retry in sidebar footer', async () => {
        const { fixture, page } = await setup({
            storageState: { status: 'error', message: 'Denied' },
        });

        expect(page.storageRetryButton).not.toBeNull();
        page.storageRetryButton?.click();

        expect(fixture.componentInstance.retryCount).toBe(1);
    });

    it('shows passive unsupported status in desktop sidebar footer when storage API is unsupported', async () => {
        const { page } = await setup({
            storageState: { status: 'success', persisted: false, supported: false },
        });

        expect(page.storageStatusFooter?.textContent).toContain('Brak wsparcia');
        expect(page.storageRetryButton).toBeNull();
    });

    it('hides the storage persistence footer on mobile layout', async () => {
        const { page } = await setup({
            isMobile: true,
            storageState: { status: 'success', persisted: false, supported: true },
        });

        expect(page.storageStatusFooter).toBeNull();
    });
});
