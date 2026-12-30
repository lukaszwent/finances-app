import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Component, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { ActiveMonthStore } from '@finances-app/shared/data/active-month/active-month.store';
import { StoragePersistenceState } from '@finances-app/shared/data/storage-persistence.model';
import { StoragePersistenceService } from '@finances-app/shared/data/storage-persistence/storage-persistence.service';
import { NavItem } from '@finances-app/shared/ui-shell/app-shell.model';
import { AppShellComponent } from '@finances-app/shared/ui-shell/app-shell/app-shell.component';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { map } from 'rxjs';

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
    private readonly breakpointObserver: BreakpointObserver = inject(BreakpointObserver);
    private readonly activeMonthStore: ActiveMonthStore = inject(ActiveMonthStore);
    private readonly storagePersistence: StoragePersistenceService =
        inject(StoragePersistenceService);

    protected readonly appTitle: string = APP_TITLE;
    protected readonly navItems: readonly NavItem[] = NAV_ITEMS;
    protected readonly isMobile: Signal<boolean> = this.createIsMobileSignal();
    protected readonly activeMonth: Signal<YearMonth> = this.activeMonthStore.activeMonth;
    protected readonly isCurrentMonth: Signal<boolean> = this.activeMonthStore.isCurrentMonth;
    protected readonly storageState: Signal<StoragePersistenceState> =
        this.storagePersistence.state;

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

    private createIsMobileSignal(): Signal<boolean> {
        return toSignal(
            this.breakpointObserver
                .observe(MOBILE_MEDIA_QUERY)
                .pipe(map((state: BreakpointState) => state.matches)),
            { initialValue: false },
        );
    }
}
