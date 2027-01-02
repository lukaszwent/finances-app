import { Routes } from '@angular/router';
import {
    householdConfiguredGuard,
    householdNotConfiguredGuard,
} from '@finances-app/shared/data/household-configured-guard/household-configured.guard';
import { budgetIncomePreloadGuard } from './domains/budget/data/budget-income-preload-guard/budget-income-preload.guard';
import { obligationsPreloadGuard } from './domains/budget/data/obligations-preload-guard/obligations-preload.guard';

export const routes: Routes = [
    {
        path: 'onboarding',
        title: 'Konfiguracja — Finanse',
        data: { hideShell: true },
        canActivate: [householdNotConfiguredGuard],
        loadComponent: () =>
            import('./domains/household/feature-onboarding/onboarding-wizard-page/onboarding-wizard-page.component').then(
                (m) => m.OnboardingWizardPageComponent,
            ),
    },
    {
        path: '',
        canActivate: [householdConfiguredGuard],
        children: [
            {
                path: 'dashboard',
                title: 'Pulpit — Finanse',
                loadComponent: () =>
                    import('./domains/analytics/feature-dashboard/dashboard-page/dashboard-page.component').then(
                        (m) => m.DashboardPageComponent,
                    ),
            },
            {
                path: 'budget',
                title: 'Budżet — Finanse',
                canActivate: [budgetIncomePreloadGuard, obligationsPreloadGuard],
                loadComponent: () =>
                    import('./domains/budget/feature-overview/budget-overview-page/budget-overview-page.component').then(
                        (m) => m.BudgetOverviewPageComponent,
                    ),
            },
            {
                path: 'budget/obligations',
                title: 'Zobowiązania — Finanse',
                canActivate: [obligationsPreloadGuard],
                loadComponent: () =>
                    import('./domains/budget/feature-obligations/obligations-manage-page/obligations-manage-page.component').then(
                        (m) => m.ObligationsManagePageComponent,
                    ),
            },
            {
                path: 'schedule',
                title: 'Harmonogram — Finanse',
                loadComponent: () =>
                    import('./domains/budget/feature-schedule/payment-schedule-page/payment-schedule-page.component').then(
                        (m) => m.PaymentSchedulePageComponent,
                    ),
            },
            {
                path: 'tricount',
                title: 'Rozliczenia — Finanse',
                loadComponent: () =>
                    import('./domains/tricount/feature-expenses/shared-expenses-page/shared-expenses-page.component').then(
                        (m) => m.SharedExpensesPageComponent,
                    ),
            },
            {
                path: 'household',
                title: 'Dom — Finanse',
                loadComponent: () =>
                    import('./domains/household/feature-setup/household-setup-page/household-setup-page.component').then(
                        (m) => m.HouseholdSetupPageComponent,
                    ),
            },
            {
                path: 'settings',
                title: 'Ustawienia — Finanse',
                loadComponent: () =>
                    import('./domains/settings/feature-settings/settings-page/settings-page.component').then(
                        (m) => m.SettingsPageComponent,
                    ),
            },
            {
                path: '',
                pathMatch: 'full',
                redirectTo: 'dashboard',
            },
        ],
    },
    {
        path: '**',
        redirectTo: 'dashboard',
    },
];
