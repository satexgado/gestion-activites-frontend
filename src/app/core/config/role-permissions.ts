import { AppUserRole } from '../models/auth/user-role.enum';
import { Permission } from '../models/auth/permission.enum';
import { UserRole } from '../models/auth/user-role.enum';

/**
 * Maps AutoSuivi (vehicle-dossier domain) roles to permissions. Supports
 * wildcard `*` for full access. Legacy JCI-activity roles (super_admin,
 * admin_branche, formateur, evaluateur, utilisateur_simple) are intentionally
 * absent — they're a separate user base with no access to this domain;
 * `roleHasPermission` returns `false` for any role missing from this map.
 */
export const ROLE_PERMISSIONS: Record<string, Permission[] | ['*']> = {
  [AppUserRole.Admin]: ['*'],
  [AppUserRole.Agent]: [
    Permission.DashboardRead,
    Permission.ClientsRead,
    Permission.ClientsWrite,
    Permission.VehiclesRead,
    Permission.VehiclesWrite,
    Permission.DossiersRead,
    Permission.DossiersWrite,
  ],
  [AppUserRole.Viewer]: [
    Permission.DashboardRead,
    Permission.ClientsRead,
    Permission.VehiclesRead,
    Permission.DossiersRead,
  ],
  [AppUserRole.Client]: [Permission.PortalRead, Permission.PortalUpload],
};

export function roleHasPermission(role: UserRole, permission: Permission): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) {
    return false;
  }
  if (permissions[0] === '*') {
    return true;
  }
  return (permissions as Permission[]).includes(permission);
}
