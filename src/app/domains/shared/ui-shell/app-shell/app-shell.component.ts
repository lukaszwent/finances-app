import { Component, computed, input, output } from '@angular/core';
import { MatButton, MatIconAnchor } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatListItem, MatListItemIcon, MatListItemTitle, MatNavList } from '@angular/material/list';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { MonthPickerComponent } from '../../ui-month-picker/month-picker/month-picker.component';
import { YearMonth } from '../../util-date/year-month.types';
import { NavItem } from '../app-shell.model';

@Component({
    selector: 'app-shell',
    imports: [
        MatButton,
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
    ],
    templateUrl: './app-shell.component.html',
    styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
    readonly isMobile = input.required<boolean>();
    readonly appTitle = input.required<string>();
    readonly navItems = input.required<readonly NavItem[]>();
    readonly settingsRoute = input('/settings');
    readonly activeMonth = input.required<YearMonth>();
    readonly isCurrentMonth = input.required<boolean>();
    readonly storageState = input.required<StoragePersistenceState>();

    readonly previousMonth = output<void>();
    readonly nextMonth = output<void>();
    readonly resetMonth = output<void>();
    readonly retryStoragePersistence = output<void>();

    protected readonly bottomNavItems = computed(() =>
        this.navItems().filter((item) => item.showInBottomNav),
    );
}
