import { Component, computed, input, output } from '@angular/core';
import { Category } from '@finances-app/shared/data/category.model';
import { Member } from '@finances-app/shared/data/member.model';
import { PaymentDestination } from '@finances-app/shared/data/payment-destination.model';
import { EditDeleteActionsComponent } from '@finances-app/shared/ui-list/edit-delete-actions/edit-delete-actions.component';
import { MoneyDisplayComponent } from '@finances-app/shared/ui-money-display/money-display/money-display.component';
import { ObligationTemplate } from '../../data/obligation-template.model';
import {
    getBillingCycleLabel,
    getObligationKindLabel,
    getPayerModeLabel,
    getVariableStrategyLabel,
} from '../../util-obligations/obligation-labels/obligation-labels';

@Component({
    selector: 'app-obligation-template-list',
    imports: [EditDeleteActionsComponent, MoneyDisplayComponent],
    templateUrl: './obligation-template-list.component.html',
    styleUrl: './obligation-template-list.component.scss',
})
export class ObligationTemplateListComponent {
    public readonly templates = input.required<readonly ObligationTemplate[]>();
    public readonly categories = input.required<readonly Category[]>();
    public readonly destinations = input.required<readonly PaymentDestination[]>();
    public readonly members = input.required<readonly Member[]>();

    public readonly editRequested = output<ObligationTemplate>();
    public readonly deleteRequested = output<ObligationTemplate>();

    protected readonly rows = computed(() => this.buildRows());

    private buildRows() {
        const categoryNames = new Map(this.categories().map((item) => [item.id, item.name]));
        const destinationNames = new Map(this.destinations().map((item) => [item.id, item.name]));
        const memberNames = new Map(this.members().map((item) => [item.id, item.name]));

        return this.templates().map((template) => ({
            template,
            kindLabel: getObligationKindLabel(template.kind),
            cycleLabel:
                template.kind === 'VARIABLE_BILL'
                    ? getBillingCycleLabel(template.billingCycle)
                    : null,
            strategyLabel:
                template.kind === 'VARIABLE_BILL' && template.variableStrategy !== 'NONE'
                    ? getVariableStrategyLabel(template.variableStrategy)
                    : null,
            categoryName: categoryNames.get(template.categoryId) ?? 'Inne',
            destinationName: destinationNames.get(template.paymentDestinationId) ?? '—',
            payerLabel: this.resolvePayerLabel(template, memberNames),
        }));
    }

    private resolvePayerLabel(
        template: ObligationTemplate,
        memberNames: ReadonlyMap<string, string>,
    ): string {
        if (template.payerAssignmentMode === 'PINNED_MEMBER' && template.pinnedMemberId) {
            return memberNames.get(template.pinnedMemberId) ?? 'Przypisany domownik';
        }

        return getPayerModeLabel(template.payerAssignmentMode);
    }
}
