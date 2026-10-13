import { HttpInterceptorFn, HttpXsrfTokenExtractor } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Origin of the API (and of /sanctum/csrf-cookie, which lives at its root) — the only host that gets credentials. */
const API_ORIGIN = new URL(environment.apiUrl, typeof document === 'undefined' ? 'http://localhost' : document.baseURI).origin;

/**
 * Sends the Sanctum session cookie on every request to the API, and manually attaches
 * X-XSRF-TOKEN on mutating requests. Angular's built-in XSRF interceptor
 * skips absolute URLs by design (it assumes a request to a different origin
 * shouldn't receive the token) — our API lives on a different port
 * (localhost:8000) than the app (localhost:4200), so that built-in
 * interceptor is always a no-op here. HttpXsrfTokenExtractor still reads the
 * XSRF-TOKEN cookie correctly; we just apply it ourselves.
 *
 * Scoped to the API origin: a request to any other host (a future third-party call, an asset)
 * must never receive the session cookie or the CSRF token.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = typeof document === 'undefined' ? 'http://localhost' : document.baseURI;
  if (new URL(req.url, base).origin !== API_ORIGIN) {
    return next(req);
  }

  let cloned = req.clone({ withCredentials: true });

  if (MUTATING_METHODS.has(req.method)) {
    const token = inject(HttpXsrfTokenExtractor).getToken();
    if (token !== null) {
      cloned = cloned.clone({ setHeaders: { 'X-XSRF-TOKEN': token } });
    }
  }

  return next(cloned);
};
