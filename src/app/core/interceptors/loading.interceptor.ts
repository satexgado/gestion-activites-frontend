import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

/**
 * Bumps LoadingService's 'global' key on every request, independently of
 * whichever calling code also tracks its own per-screen loading state via
 * BaseApiService.trackLoading() (never double-counted — LoadingService's
 * start()/stop() use a per-key count, not a shared flag). Currently has no
 * consumer of its own (the global progress bar UI that used to read
 * LoadingService.globalLoading() was removed as unused) — kept as
 * ready-to-use infrastructure for a future global loading indicator.
 */
export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loadingService = inject(LoadingService);
  loadingService.start('global');
  return next(req).pipe(finalize(() => loadingService.stop('global')));
};
