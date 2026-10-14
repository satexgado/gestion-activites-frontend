import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { Permission } from '../../core/models/auth/permission.enum';

/** Mounted under /portal, behind AuthGuard + PortalGuard (see app.routes.ts). The space is read-only except for the profile. */
export const CLIENT_PORTAL_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./overview/overview.component').then((m) => m.OverviewComponent),
    canActivate: [permissionGuard],
    data: { title: "Vue d'ensemble", permissions: [Permission.PortalRead] },
  },
  {
    path: 'dossiers',
    loadComponent: () => import('./my-dossiers/my-dossiers.component').then((m) => m.MyDossiersComponent),
    canActivate: [permissionGuard],
    data: { title: 'Mes dossiers', permissions: [Permission.PortalRead] },
  },
  {
    path: 'vehicules',
    loadComponent: () => import('./my-vehicles/my-vehicles.component').then((m) => m.MyVehiclesComponent),
    canActivate: [permissionGuard],
    data: { title: 'Mes véhicules', permissions: [Permission.PortalRead] },
  },
  {
    path: 'titulaires',
    loadComponent: () => import('./my-titulaires/my-titulaires.component').then((m) => m.MyTitulairesComponent),
    canActivate: [permissionGuard],
    data: { title: 'Mes titulaires', permissions: [Permission.PortalRead] },
  },
  {
    path: 'documents',
    loadComponent: () => import('./documents/portal-documents.component').then((m) => m.PortalDocumentsComponent),
    canActivate: [permissionGuard],
    data: { title: 'Documents', permissions: [Permission.PortalRead] },
  },
  {
    path: 'paiements',
    loadComponent: () => import('./payments/payments.component').then((m) => m.PortalPaymentsComponent),
    canActivate: [permissionGuard],
    data: { title: 'Paiements', permissions: [Permission.PortalRead] },
  },
  {
    path: 'profil',
    loadComponent: () => import('./profile/profile.component').then((m) => m.ProfileComponent),
    canActivate: [permissionGuard],
    data: { title: 'Mon profil', permissions: [Permission.PortalRead] },
  },
  {
    path: 'aide',
    loadComponent: () => import('../help-center/help-center.component').then((m) => m.HelpCenterComponent),
    canActivate: [permissionGuard],
    data: { title: "Centre d'aide", permissions: [Permission.PortalRead] },
  },
  {
    // Old bookmarks / e-mail links to /portal/<id>: the detail now lives in the "Mes dossiers" panel,
    // opened on that dossier (same /portal/dossiers?dossier=<id> target as the in-app notifications).
    path: ':id',
    redirectTo: ({ params }) => inject(Router).createUrlTree(['/portal/dossiers'], { queryParams: { dossier: params['id'] } }),
  },
];
