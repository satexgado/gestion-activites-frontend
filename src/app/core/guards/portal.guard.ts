import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AppUserRole } from '../models/auth/user-role.enum';
import { AuthService } from '../services/auth.service';

/** Restricts portal routes to client users; staff are redirected to dashboard. */
@Injectable({ providedIn: 'root' })
export class PortalGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  /**
   * Waits for the session probe itself: Angular runs a route's canActivate guards concurrently, so
   * on a cold load (refresh, deep link, e-mail link) this guard used to read the user before
   * AuthGuard's bootstrap had filled it, take a client for staff and bounce them to /dashboard —
   * dropping the portal URL they came for.
   */
  canActivate(): Observable<boolean> {
    return this.authService.bootstrapSession().pipe(
      map(() => {
        if (!this.authService.currentUser) {
          // No session: AuthGuard sends the visitor to /login and remembers the URL.
          return false;
        }
        if (this.authService.hasRole(AppUserRole.Client)) {
          return true;
        }
        this.router.navigate(['/dashboard']);
        return false;
      })
    );
  }
}
