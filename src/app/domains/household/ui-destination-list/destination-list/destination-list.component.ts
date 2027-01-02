import { Component, computed, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Member } from '@finances-app/shared/data/member.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';
import { EditDeleteActionsComponent } from '@finances-app/shared/ui-list/edit-delete-actions/edit-delete-actions.component';
import { Nullable, Optional } from '@finances-app/shared/util-types/nullability.types';
import { DestinationSection } from '../destination-list.types';

@Component({
    selector: 'app-destination-list',
    imports: [EditDeleteActionsComponent, MatButton, MatIcon],
    templateUrl: './destination-list.component.html',
    styleUrl: './destination-list.component.scss',
})
export class DestinationListComponent {
    public readonly members = input.required<readonly Member[]>();
    public readonly jointAccounts = input.required<readonly PaymentDestination[]>();
    public readonly personalAccounts = input.required<readonly PaymentDestination[]>();
    public readonly externalPayees = input.required<readonly PaymentDestination[]>();

    public readonly addRequested = output<PaymentDestinationKind>();
    public readonly editRequested = output<PaymentDestination>();
    public readonly deleteRequested = output<PaymentDestination>();

    protected readonly sections = computed(() => this.buildSections());

    protected findOwner(ownerMemberId: Nullable<string>): Optional<Member> {
        if (!ownerMemberId) {
            return undefined;
        }

        return this.members().find((member) => member.id === ownerMemberId);
    }

    protected isDefaultPersonalAccount(destination: PaymentDestination): boolean {
        const owner = this.findOwner(destination.ownerMemberId);

        return owner?.defaultPersonalAccountId === destination.id;
    }

    private buildSections(): readonly DestinationSection[] {
        const jointAccounts = this.jointAccounts();
        const canDeleteJointAccount = jointAccounts.length > 1;

        return [
            {
                kind: 'JOINT_ACCOUNT',
                title: 'Konto wspólne',
                icon: 'account_balance',
                emptyText: 'Brak kont wspólnych.',
                items: jointAccounts,
                showOwnerMeta: false,
                canDelete: canDeleteJointAccount,
                deleteBlockedHint: canDeleteJointAccount
                    ? null
                    : 'Wymagane jest co najmniej jedno konto wspólne',
            },
            {
                kind: 'PERSONAL_ACCOUNT',
                title: 'Konta osobiste',
                icon: 'credit_card',
                emptyText: 'Brak kont osobistych.',
                items: this.personalAccounts(),
                showOwnerMeta: true,
                canDelete: true,
                deleteBlockedHint: null,
            },
            {
                kind: 'EXTERNAL_PAYEE',
                title: 'Odbiorcy zewnętrzni',
                icon: 'receipt_long',
                emptyText: 'Brak odbiorców zewnętrznych (np. wspólnota, dostawca prądu).',
                items: this.externalPayees(),
                showOwnerMeta: false,
                canDelete: true,
                deleteBlockedHint: null,
            },
        ];
    }
}
