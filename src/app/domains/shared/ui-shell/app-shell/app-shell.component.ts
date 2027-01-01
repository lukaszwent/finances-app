import { Component, computed, input, output } from '@angular/core';
import { MatIconAnchor } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatListItem, MatListItemIcon, MatListItemTitle, MatNavList } from '@angular/material/list';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { MonthPickerComponent } from '../../ui-month-picker/month-picker/month-picker.component';
import { StorageStatusComponent } from '../../ui-storage-status/storage-status/storage-status.component';
import { YearMonth } from '../../util-date/year-month.types';
import { NavItem } from '../app-shell.model';

@Component({
    selector: 'app-shell',
    imports: [
        MatIcon,
        MatIconAnchor,
        MatListItem,
        MatListItemIcon,
        MatListItemTitle,
        MatNavList,
        MatSidenav,
        MatSidenavContainer,
        MatSidenavContent,
        MatToolbar,
        MonthPickerComponent,
        RouterLink,
        RouterLinkActive,
        StorageStatusComponent,
    ],
    templateUrl: './app-shell.component.html',
    styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
    public readonly isMobile = input.required<boolean>();
    public readonly appTitle = input.required<string>();
    public readonly navItems = input.required<readonly NavItem[]>();
    public readonly settingsRoute = input('/settings');
    public readonly activeMonth = input.required<YearMonth>();
    public readonly isCurrentMonth = input.required<boolean>();
    public readonly storageState = input.required<StoragePersistenceState>();

    public readonly previousMonth = output<void>();
    public readonly nextMonth = output<void>();
    public readonly resetMonth = output<void>();
    public readonly retryStoragePersistence = output<void>();

    protected readonly bottomNavItems = computed(() =>
        this.navItems().filter((item) => item.showInBottomNav),
    );
}
