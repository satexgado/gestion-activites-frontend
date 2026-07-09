import { Routes } from '@angular/router';
import { permissionGuard } from '../../../core/guards/permission.guard';

export const ADMIN_USERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./list/admin-user-list.component').then((m) => m.AdminUserListComponent),
    canActivate: [permissionGuard],
    data: { title: 'Utilisateurs', requiresFullAccess: true },
  },
  {
    path: 'new',
    loadComponent: () => import('./form/admin-user-form.component').then((m) => m.AdminUserFormComponent),
    canActivate: [permissionGuard],
    data: { title: 'Nouvel utilisateur', requiresFullAccess: true },
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./form/admin-user-form.component').then((m) => m.AdminUserFormComponent),
    canActivate: [permissionGuard],
    data: { title: "Modifier l'utilisateur", requiresFullAccess: true },
  },
];
