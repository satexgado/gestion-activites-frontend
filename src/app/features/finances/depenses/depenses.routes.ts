import { Routes } from '@angular/router';
import { permissionGuard } from '../../../core/guards/permission.guard';
import { Permission } from '../../../core/models/auth/permission.enum';

export const DEPENSES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./list/depense-list.component').then((m) => m.DepenseListComponent),
    canActivate: [permissionGuard],
    data: { title: 'Dépenses', permissions: [Permission.DossiersRead] },
  },
];
