import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { Permission } from '../../core/models/auth/permission.enum';

/**
 * `''` and `finalises` map to the same list component with a different
 * `dossierStatus` in route data (nav-items.ts links them as separate items).
 */
export const DOSSIERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./list/dossier-list.component').then((m) => m.DossierListComponent),
    canActivate: [permissionGuard],
    data: { title: 'Dossiers actifs', permissions: [Permission.DossiersRead], dossierStatus: 'active' },
  },
  {
    path: 'finalises',
    loadComponent: () => import('./list/dossier-list.component').then((m) => m.DossierListComponent),
    canActivate: [permissionGuard],
    data: { title: 'Dossiers finalisés', permissions: [Permission.DossiersRead], dossierStatus: 'completed' },
  },
  {
    path: 'new',
    loadComponent: () => import('./form/dossier-form.component').then((m) => m.DossierFormComponent),
    canActivate: [permissionGuard],
    data: { title: 'Nouveau dossier', permissions: [Permission.DossiersWrite] },
  },
  {
    // Must stay before the ':id' catch-all below — otherwise ':id' would
    // capture the literal segment 'analyses' as a dossier id.
    path: 'analyses',
    loadComponent: () => import('./analytics/dossier-analytics.component').then((m) => m.DossierAnalyticsComponent),
    canActivate: [permissionGuard],
    data: { title: 'Analyses', permissions: [Permission.DossiersRead] },
  },
  {
    path: ':id',
    loadComponent: () => import('./detail/dossier-detail.component').then((m) => m.DossierDetailComponent),
    canActivate: [permissionGuard],
    data: { title: 'Détail dossier', permissions: [Permission.DossiersRead] },
  },
];
