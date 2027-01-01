import { Component } from '@angular/core';
import { PlaceholderPageComponent } from '@finances-app/shared/ui-placeholder-page/placeholder-page/placeholder-page.component';

@Component({
    selector: 'app-budget-overview-page',
    imports: [PlaceholderPageComponent],
    template: `
        <app-placeholder-page
            heading="Budżet"
            description="Dochody, proporcje i podział zobowiązań — widok w przygotowaniu."
        />
    `,
})
export class BudgetOverviewPageComponent {}
