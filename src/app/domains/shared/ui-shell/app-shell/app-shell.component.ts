import {
    Component,
    computed,
    input,
    InputSignal,
    output,
    OutputEmitterRef,
    Signal,
} from '@angular/core';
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
    public readonly isMobile: InputSignal<boolean> = input.required<boolean>();
    public readonly appTitle: InputSignal<string> = input.required<string>();
    public readonly navItems: InputSignal<readonly NavItem[]> =
        input.required<readonly NavItem[]>();
    public readonly settingsRoute: InputSignal<string> = input('/settings');
    public readonly activeMonth: InputSignal<YearMonth> = input.required<YearMonth>();
    public readonly isCurrentMonth: InputSignal<boolean> = input.required<boolean>();
    public readonly storageState: InputSignal<StoragePersistenceState> =
        input.required<StoragePersistenceState>();

    public readonly previousMonth: OutputEmitterRef<void> = output<void>();
    public readonly nextMonth: OutputEmitterRef<void> = output<void>();
    public readonly resetMonth: OutputEmitterRef<void> = output<void>();
    public readonly retryStoragePersistence: OutputEmitterRef<void> = output<void>();

    protected readonly bottomNavItems: Signal<readonly NavItem[]> = computed(() =>
        this.navItems().filter((item: NavItem) => item.showInBottomNav),
    );
}
