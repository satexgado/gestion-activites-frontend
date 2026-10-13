import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import { tap, catchError, timeout, switchMap, map, shareReplay } from 'rxjs/operators';
import { User } from '../models/auth/user.model';
import { ProfileUpdatePayload } from '../models/auth/profile-update.model';
import { UserRole } from '../models/auth/user-role.enum';
import { Permission } from '../models/auth/permission.enum';
import { environment } from '../../../environments/environment';
import { SKIP_ERROR_HANDLING } from './http/api-error.util';
import { UndoToastService } from '../../shared/ui/undo-toast/undo-toast.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  // Sanctum's csrf-cookie route lives at the app root, not under /api.
  private readonly rootUrl = environment.apiUrl.replace(/\/api$/, '');
  private readonly currentUserSubject = new BehaviorSubject<User | null>(null);
  readonly currentUser$ = this.currentUserSubject.asObservable();
  /**
   * Fires (with the leaving user's id) when a session really ends — manual logout, or a 401/419 from the API.
   * Services holding per-user data (recent searches, the offline read cache) clear themselves on it.
   * Deliberately NOT tied to clearSession(): that also runs at login and when the /user probe fails
   * offline, where wiping data would be wrong. Form drafts and the offline action queue are never
   * dropped here — they are per-user and meant to survive a session expiry.
   */
  readonly sessionEnded$ = new Subject<number | null>();
  /** One-shot guard so N parallel 401s end the session (and toast, and redirect) once. */
  private sessionEndHandled = false;
  private readonly isBrowser: boolean;

  /** Cached one-shot /user check so guards/resolvers don't re-hit the network on every navigation. Reset on clearSession(). */
  private bootstrapSession$: Observable<boolean> | null = null;

  constructor(
    private http: HttpClient,
    private undoToast: UndoToastService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  private ensureCsrfCookie(): Observable<void> {
    return this.http.get<void>(`${this.rootUrl}/sanctum/csrf-cookie`, { withCredentials: true });
  }

  /** `login` may be an email, a username, or a phone number — see AuthController::login(). */
  login(login: string, password: string, remember = false): Observable<{ user: User }> {
    this.clearSession();
    this.sessionEndHandled = false;
    return this.ensureCsrfCookie().pipe(
      switchMap(() =>
        this.http
          .post<{ user: User }>(
            `${this.apiUrl}/login`,
            { login, password, remember },
            { headers: { [SKIP_ERROR_HANDLING]: '1' } }
          )
          .pipe(
            // Bounded wait: without this, an unreachable/hanging backend leaves the
            // login button waiting indefinitely with no feedback — indistinguishable
            // from a frozen UI.
            timeout(15000),
            tap((response) => this.currentUserSubject.next(response.user))
          )
      )
    );
  }

  logout(): Observable<void> {
    // Flush any deferred deletions first so they fire while the session cookie is still valid —
    // clearSession() below would otherwise cause a late DELETE to 401 after the user has logged out.
    this.undoToast.flushAll();
    const request$ = this.http.post<void>(`${this.apiUrl}/logout`, {});
    this.sessionEnded$.next(this.currentUserSubject.value?.id ?? null);
    this.clearSession();
    return request$;
  }

  updateProfile(payload: ProfileUpdatePayload): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/user`, payload)
      .pipe(tap((user) => this.currentUserSubject.next(user)));
  }

  getCurrentUser(): Observable<User> {
    // Sole caller is bootstrapSession()'s session probe: it must never trigger
    // errorInterceptor's 401 redirect (that would cancel/restart the very
    // navigation that's checking the session, looping forever) — the caller
    // already handles the failure via bootstrapSession()'s own catchError.
    return this.http
      .get<User>(`${this.apiUrl}/user`, { headers: { [SKIP_ERROR_HANDLING]: '1' } })
      .pipe(
        tap((user) => this.currentUserSubject.next(user)),
        catchError((err) => {
          this.clearSession();
          return throwError(() => err);
        })
      );
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  /** Pushes a freshly-fetched user (e.g. from OnboardingService's PATCH) without a full re-login. */
  setCurrentUser(user: User): void {
    this.sessionEndHandled = false;
    this.currentUserSubject.next(user);
  }

  /**
   * Resolves once the current cookie session (if any) has been checked against
   * the backend. Short-circuits to true when a user is already in memory (e.g.
   * right after login()), so it never re-hits /user unnecessarily. SSR-guarded:
   * a server-rendered request has no browser cookie to send, so this is only
   * meaningful in the browser (same limitation as StorageService).
   */
  bootstrapSession(): Observable<boolean> {
    if (this.currentUserSubject.value) {
      return of(true);
    }
    if (!this.isBrowser) {
      return of(false);
    }
    if (!this.bootstrapSession$) {
      this.bootstrapSession$ = this.getCurrentUser().pipe(
        map(() => true),
        catchError(() => of(false)),
        shareReplay(1)
      );
    }
    return this.bootstrapSession$;
  }

  /**
   * The API says the session is over (401, or 419 on a mutating call). Returns true only for the first
   * such failure since the last login, so the caller toasts and redirects exactly once.
   */
  handleSessionExpiry(): boolean {
    if (this.sessionEndHandled) {
      return false;
    }
    this.sessionEndHandled = true;
    this.sessionEnded$.next(this.currentUserSubject.value?.id ?? null);
    this.clearSession();
    return true;
  }

  clearSession(): void {
    this.currentUserSubject.next(null);
    this.bootstrapSession$ = null;
  }

  hasRole(role: UserRole | UserRole[]): boolean {
    const user = this.currentUserSubject.value;
    if (!user) {
      return false;
    }
    if (Array.isArray(role)) {
      return role.includes(user.role);
    }
    return user.role === role;
  }

  hasPermission(permission: Permission): boolean {
    const user = this.currentUserSubject.value;
    return !!user && user.permissions.includes(permission);
  }

  hasAnyPermission(permissions: Permission[]): boolean {
    return permissions.some((permission) => this.hasPermission(permission));
  }

  /** Sole gate for the admin module (users/roles/dossier-assignments) — separate from the delegable permission catalog. */
  get isFullAccess(): boolean {
    return this.currentUserSubject.value?.isFullAccess ?? false;
  }
}
