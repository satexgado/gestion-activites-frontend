import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { Permission } from '../../core/models/auth/permission.enum';

export const POSTE_DE_TRAVAIL_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./page/poste-de-travail-page.component').then((m) => m.PosteDeTravailPageComponent),
    canActivate: [permissionGuard],
    data: { title: 'Poste de travail', permissions: [Permission.DossiersRead] },
  },
];
