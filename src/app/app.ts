import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ActiveMonthStore } from '@finances-app/shared/data/active-month/active-month.store';
import { StoragePersistenceService } from '@finances-app/shared/data/storage-persistence/storage-persistence.service';
import { NavItem } from '@finances-app/shared/ui-shell/app-shell.model';
import { AppShellComponent } from '@finances-app/shared/ui-shell/app-shell/app-shell.component';
import { filter, map } from 'rxjs';

const MOBILE_MEDIA_QUERY = '(max-width: 959.98px)';
const APP_TITLE = 'Finanse';
const NAV_ITEMS: readonly NavItem[] = [
    { label: 'Pulpit', route: '/dashboard', icon: 'dashboard', showInBottomNav: true },
    { label: 'Budżet', route: '/budget', icon: 'pie_chart', showInBottomNav: true },
    { label: 'Harmonogram', route: '/schedule', icon: 'calendar_month', showInBottomNav: true },
    { label: 'Rozliczenia', route: '/tricount', icon: 'balance', showInBottomNav: true },
    { label: 'Dom', route: '/household', icon: 'home', showInBottomNav: true },
    { label: 'Ustawienia', route: '/settings', icon: 'settings', showInBottomNav: false },
];

@Component({
    imports: [AppShellComponent, RouterOutlet],
    selector: 'app-root',
    styleUrl: './app.scss',
    templateUrl: './app.html',
})
export class App {
    private readonly breakpointObserver = inject(BreakpointObserver);
    private readonly router = inject(Router);
    private readonly activeMonthStore = inject(ActiveMonthStore);
    private readonly storagePersistence = inject(StoragePersistenceService);

    protected readonly appTitle = APP_TITLE;
    protected readonly navItems = NAV_ITEMS;
    protected readonly hideShell = this.createHideShellSignal();
    protected readonly isMobile = this.createIsMobileSignal();
    protected readonly activeMonth = this.activeMonthStore.activeMonth;
    protected readonly isCurrentMonth = this.activeMonthStore.isCurrentMonth;
    protected readonly storageState = this.storagePersistence.state;

    protected onPreviousMonth(): void {
        this.activeMonthStore.previousMonth();
    }

    protected onNextMonth(): void {
        this.activeMonthStore.nextMonth();
    }

    protected onResetMonth(): void {
        this.activeMonthStore.resetToCurrentMonth();
    }

    protected onRetryStoragePersistence(): void {
        void this.storagePersistence.requestPersistence();
    }

    private createHideShellSignal() {
        return toSignal(
            this.router.events.pipe(
                filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                map(() => {
                    let route = this.router.routerState.snapshot.root;

                    while (route.firstChild) {
                        route = route.firstChild;
                    }

                    return route.data['hideShell'] === true;
                }),
            ),
            { initialValue: false },
        );
    }

    private createIsMobileSignal() {
        return toSignal(
            this.breakpointObserver.observe(MOBILE_MEDIA_QUERY).pipe(map((state) => state.matches)),
            { initialValue: false },
        );
    }
}
