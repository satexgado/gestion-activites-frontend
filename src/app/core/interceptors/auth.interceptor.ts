import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { StorageService } from '../services/storage.service';

/**
 * Attaches the bearer token to every outgoing request when a session exists.
 * Reads the token via StorageService directly, not AuthService — AuthService's
 * constructor fires an HTTP call (loadStoredUser), and injecting AuthService
 * here would recreate that request through this same interceptor, causing an
 * NG0200 circular dependency during AuthService's own construction.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(StorageService).getItem('token');

  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    })
  );
};
