import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import {
    STORAGE_MANAGER,
    StoragePersistenceService,
} from '@finances-app/shared/data/storage-persistence/storage-persistence.service';
import { BehaviorSubject } from 'rxjs';
import { describe, expect, it, Mock, vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
    async function setup(options: { isMobile?: boolean; persisted?: boolean } = {}) {
        const breakpoint$: BehaviorSubject<BreakpointState> = new BehaviorSubject<BreakpointState>({
            matches: options.isMobile ?? false,
            breakpoints: {},
        });
        const persistSpy: Mock<() => Promise<boolean>> = vi.fn(
            async (): Promise<boolean> => options.persisted ?? true,
        );

        TestBed.configureTestingModule({
            imports: [App],
            providers: [
                provideRouter(routes),
                {
                    provide: BreakpointObserver,
                    useValue: { observe: () => breakpoint$.asObservable() },
                },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date(2026, 11, 17) },
                {
                    provide: STORAGE_MANAGER,
                    useValue: {
                        persisted: async () => false,
                        persist: persistSpy,
                    },
                },
            ],
        });

        const storage: StoragePersistenceService = TestBed.inject(StoragePersistenceService);

        await storage.requestPersistence();

        const fixture: ComponentFixture<App> = TestBed.createComponent(App);
        const router: Router = TestBed.inject(Router);
        const monthStore: ActiveMonthStore = TestBed.inject(ActiveMonthStore);

        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, router, monthStore, breakpoint$, persistSpy };
    }

    it('redirects empty and unknown routes to /dashboard and lazy-loads /tricount', async () => {
        const { fixture, router } = await setup();

        await router.navigateByUrl('');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/dashboard');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pulpit');

        await router.navigateByUrl('/tricount');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/tricount');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Rozliczenia');

        await router.navigateByUrl('/nie-istnieje');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/dashboard');
    });

    it('updates ActiveMonthStore when clicking month picker controls', async () => {
        const { fixture, monthStore } = await setup();
        const el: HTMLElement = fixture.nativeElement as HTMLElement;

        el.querySelector<HTMLButtonElement>('button[aria-label="Następny miesiąc"]')?.click();
        fixture.detectChanges();
        expect(monthStore.activeMonth()).toBe('2027-01');

        el.querySelector<HTMLButtonElement>(
            'button[aria-label="Wróć do bieżącego miesiąca"]',
        )?.click();
        fixture.detectChanges();
        expect(monthStore.activeMonth()).toBe('2026-12');

        el.querySelector<HTMLButtonElement>('button[aria-label="Poprzedni miesiąc"]')?.click();
        fixture.detectChanges();
        expect(monthStore.activeMonth()).toBe('2026-11');
    });

    it('switches layout from BreakpointObserver and retries storage persistence from sidebar', async () => {
        const { fixture, breakpoint$, persistSpy } = await setup({
            isMobile: false,
            persisted: false,
        });
        const el: HTMLElement = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('mat-sidenav')).not.toBeNull();
        expect(persistSpy).toHaveBeenCalledTimes(1);

        el.querySelector<HTMLButtonElement>('.app-shell__storage-footer button')?.click();
        await fixture.whenStable();
        expect(persistSpy).toHaveBeenCalledTimes(2);

        breakpoint$.next({ matches: true, breakpoints: {} });
        fixture.detectChanges();
        await fixture.whenStable();

        expect(el.querySelector('mat-sidenav')).toBeNull();
        expect(el.querySelector('nav.bottom-nav')).not.toBeNull();
    });
});
