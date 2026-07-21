import { HttpErrorResponse } from '@angular/common/http';

/**
 * Bloc 3 PWA — true only when the browser couldn't complete the request at all
 * (offline, DNS failure, connection refused/timeout) — Angular's HttpClient reports
 * these as status 0, distinct from a real HTTP error status returned by a reachable
 * server (401/403/404/500…), which must keep failing normally rather than silently
 * falling back to a stale snapshot.
 */
export function isNetworkFailure(err: unknown): boolean {
  return err instanceof HttpErrorResponse && err.status === 0;
}
