import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { Category } from '@finances-app/shared/data/category.model';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { UpdateMemberInput } from '@finances-app/shared/data/member.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { CategoryManagerComponent } from '../../ui-category-manager/category-manager/category-manager.component';
import { DestinationListComponent } from '../../ui-destination-list/destination-list/destination-list.component';
import { MemberFormComponent } from '../../ui-member-form/member-form/member-form.component';
import { CategoryDialogComponent } from '../category-dialog/category-dialog.component';
import { ConfirmDeleteDialogComponent } from '../confirm-delete-dialog/confirm-delete-dialog.component';
import { DestinationDialogComponent } from '../destination-dialog/destination-dialog.component';
import { CategoryDialogData, DeleteTarget, DestinationDialogData } from '../household-setup.types';

@Component({
    selector: 'app-household-setup-page',
    imports: [
        CategoryManagerComponent,
        DestinationListComponent,
        MatButton,
        MatProgressSpinner,
        MatTab,
        MatTabGroup,
        MemberFormComponent,
    ],
    templateUrl: './household-setup-page.component.html',
    styleUrl: './household-setup-page.component.scss',
})
export class HouseholdSetupPageComponent {
    private readonly store = inject(HouseholdDirectoryStore);
    private readonly dialog = inject(MatDialog);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly state = this.store.state;
    protected readonly members = this.store.members;
    protected readonly jointAccounts = this.store.jointAccounts;
    protected readonly personalAccounts = this.store.personalAccounts;
    protected readonly externalPayees = this.store.externalPayees;
    protected readonly categories = this.store.categories;
    protected readonly saving = signal(false);

    constructor() {
        void this.store.ensureLoaded();
    }

    protected onRetryLoad(): void {
        void this.store.reload();
    }

    protected async onSaveMembers(updates: readonly UpdateMemberInput[]): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.store.updateMembers(updates),
            successMessage: 'Zapisano dane domowników.',
            snackBar: this.snackBar,
            saving: this.saving,
        });
    }

    protected openAddDestination(kind: PaymentDestinationKind): void {
        this.openDestinationDialog({
            destination: null,
            initialKind: kind,
        });
    }

    protected openEditDestination(destination: PaymentDestination): void {
        this.openDestinationDialog({
            destination,
            initialKind: destination.kind,
        });
    }

    protected openDeleteDestination(destination: PaymentDestination): void {
        this.openConfirmDeleteDialog({ kind: 'destination', entity: destination });
    }

    protected openAddCategory(): void {
        this.openCategoryDialog({ category: null });
    }

    protected openEditCategory(category: Category): void {
        this.openCategoryDialog({ category });
    }

    protected openDeleteCategory(category: Category): void {
        this.openConfirmDeleteDialog({ kind: 'category', entity: category });
    }

    private openDestinationDialog(data: DestinationDialogData): void {
        this.dialog.open(DestinationDialogComponent, {
            width: '440px',
            maxWidth: '94vw',
            data,
        });
    }

    private openCategoryDialog(data: CategoryDialogData): void {
        this.dialog.open(CategoryDialogComponent, {
            width: '440px',
            maxWidth: '94vw',
            data,
        });
    }

    private openConfirmDeleteDialog(data: DeleteTarget): void {
        this.dialog.open(ConfirmDeleteDialogComponent, {
            width: '400px',
            maxWidth: '94vw',
            data,
        });
    }
}
