import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { StorageService } from '../services/storage.service';
import { NotificationService } from '../services/notification.service';
import { mapHttpError, SKIP_ERROR_HANDLING } from '../services/http/api-error.util';

/**
 * Normalizes every HTTP error to `ApiError`, clears the stored token and
 * redirects to /login on 401, and shows a toast unless the request opted out
 * via the `SKIP_ERROR_HANDLING` header (set that when a component wants to
 * render its own inline error instead of a global toast).
 *
 * Reads/clears the token via StorageService directly, not AuthService —
 * AuthService's constructor fires an HTTP call (loadStoredUser) that passes
 * through this interceptor, so injecting AuthService here would cause an
 * NG0200 circular dependency during AuthService's own construction. Skipping
 * `currentUserSubject` reset is an acceptable trade-off: a 401 redirects to
 * /login immediately after, tearing down anything reading `currentUser`.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const notifications = inject(NotificationService);
  const storage = inject(StorageService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const apiError = mapHttpError(error);

      if (error.status === 401) {
        storage.removeItem('token');
        router.navigate(['/login']);
      }

      if (!req.headers.has(SKIP_ERROR_HANDLING)) {
        notifications.error(apiError.message);
      }

      return throwError(() => apiError);
    })
  );
};
