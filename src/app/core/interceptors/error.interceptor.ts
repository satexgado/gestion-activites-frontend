import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { mapHttpError, SKIP_ERROR_HANDLING } from '../services/http/api-error.util';

/** A page to come back to after logging in again — in-app, never /login itself. */
function returnUrlOf(url: string): string | null {
  return url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login') ? url : null;
}

/**
 * Normalizes every HTTP error to `ApiError`, ends the session and redirects to /login on 401 (or 419 —
 * Laravel's CSRF/session expiry on a mutating call, which arrives before authentication), and shows a
 * toast unless the request opted out via the `SKIP_ERROR_HANDLING` header (set that when a component
 * wants to render its own inline error instead of a global toast).
 *
 * Parallel failures (a dashboard fires ~17 requests) end the session once: one toast, one redirect,
 * remembering the page the user was on.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const notifications = inject(NotificationService);
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const apiError = mapHttpError(error);

      if (!req.headers.has(SKIP_ERROR_HANDLING)) {
        if (error.status === 401 || error.status === 419) {
          const returnUrl = returnUrlOf(router.url);
          if (authService.handleSessionExpiry()) {
            notifications.error(
              error.status === 401 && apiError.message && apiError.message !== 'Unauthenticated.'
                ? apiError.message
                : 'Votre session a expiré, veuillez vous reconnecter.'
            );
            router.navigate(['/login'], returnUrl ? { queryParams: { returnUrl } } : undefined);
          }
        } else if (error.status === 429) {
          notifications.error('Trop de requêtes en peu de temps. Patientez quelques instants avant de réessayer.');
        } else {
          notifications.error(apiError.message);
        }
      }

      return throwError(() => apiError);
    })
  );
};
