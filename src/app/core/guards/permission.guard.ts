import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { AppRouteData } from '../config/route-data.types';
import { Permission } from '../models/auth/permission.enum';

/**
 * Route guard checking `route.data.permissions` against the current user
 * (any-match). Routes with no `permissions` entry are allowed through —
 * pair with `AuthGuard`/`PortalGuard` at the shell level for session/role checks.
 */
export const permissionGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const required = (route.data as AppRouteData)?.permissions;

  if (!required?.length || authService.hasAnyPermission(required)) {
    return true;
  }

  // The fallback must be based on an actual permission the user holds, not a
  // role special-case: picking a fixed route (e.g. always /dashboard) loops
  // forever for any account that fails that same permission check too —
  // which includes every legacy JCI-activity role (super_admin included),
  // since they were deliberately given zero AutoSuivi permissions.
  if (authService.hasPermission(Permission.DashboardRead)) {
    router.navigate(['/dashboard']);
  } else if (authService.hasPermission(Permission.PortalRead)) {
    router.navigate(['/portal']);
  } else {
    // No AutoSuivi permission at all (e.g. a legacy-only account): there is
    // no valid landing page for them in this app. Log out rather than strand
    // them on a route they can never pass — /login has no permission gate,
    // so this can never loop.
    authService.clearSession();
    router.navigate(['/login']);
  }
  return false;
};
