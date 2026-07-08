import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { PortalGuard } from './core/guards/portal.guard';
import { AuthResolver } from './core/services/auth.resolver';
import { BackofficeShellComponent } from './core/layout/backoffice-shell/backoffice-shell.component';
import { PortalShellComponent } from './core/layout/portal-shell/portal-shell.component';

export const routes: Routes = [
  {
    // Redesign style guide / component reference — no shell, no auth guard.
    path: 'design-system',
    loadComponent: () =>
      import('./design-system/design-system-page/design-system-page.component').then(
        (m) => m.DesignSystemPageComponent
      ),
  },
  {
    path: 'login',
    resolve: { auth: AuthResolver },
    loadChildren: () => import('./features/auth/auth-module').then((m) => m.AuthModule),
  },
  {
    path: 'portal',
    component: PortalShellComponent,
    canActivate: [AuthGuard, PortalGuard],
    loadChildren: () =>
      import('./features/client-portal/client-portal.routes').then((m) => m.CLIENT_PORTAL_ROUTES),
  },
  {
    path: '',
    component: BackofficeShellComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'clients',
        loadChildren: () => import('./features/clients/clients.routes').then((m) => m.CLIENTS_ROUTES),
      },
      {
        path: 'vehicles',
        loadChildren: () => import('./features/vehicles/vehicles.routes').then((m) => m.VEHICLES_ROUTES),
      },
      {
        path: 'dossiers',
        loadChildren: () => import('./features/dossiers/dossiers.routes').then((m) => m.DOSSIERS_ROUTES),
      },
      {
        path: 'admin/document-types',
        loadChildren: () =>
          import('./features/document-types/document-types.routes').then((m) => m.DOCUMENT_TYPES_ROUTES),
      },
      {
        path: 'admin/process-templates',
        loadChildren: () =>
          import('./features/process-templates/process-templates.routes').then(
            (m) => m.PROCESS_TEMPLATES_ROUTES
          ),
      },
    ],
  },
  { path: '**', redirectTo: '/dashboard' },
];
