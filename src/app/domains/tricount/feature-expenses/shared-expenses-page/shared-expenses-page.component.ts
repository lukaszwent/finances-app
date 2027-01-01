import { Component } from '@angular/core';
import { PlaceholderPageComponent } from '@finances-app/shared/ui-placeholder-page/placeholder-page/placeholder-page.component';

@Component({
    selector: 'app-shared-expenses-page',
    imports: [PlaceholderPageComponent],
    template: `
        <app-placeholder-page
            heading="Rozliczenia"
            description="Wspólne wydatki i saldo rozliczeń — widok w przygotowaniu."
        />
    `,
})
export class SharedExpensesPageComponent {}
