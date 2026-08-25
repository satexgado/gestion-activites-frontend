import { Routes } from '@angular/router';
import { permissionGuard } from '../../../core/guards/permission.guard';
import { Permission } from '../../../core/models/auth/permission.enum';

export const FRAIS_DOSSIER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./list/frais-dossier-list.component').then((m) => m.FraisDossierListComponent),
    canActivate: [permissionGuard],
    data: { title: 'Frais de dossier', permissions: [Permission.DossiersRead] },
  },
];
