import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError, timeout } from 'rxjs/operators';
import { User } from '../models/auth/user.model';
import { ProfileUpdatePayload } from '../models/auth/profile-update.model';
import { UserRole } from '../models/auth/user-role.enum';
import { Permission } from '../models/auth/permission.enum';
import { environment } from '../../../environments/environment';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly currentUserSubject = new BehaviorSubject<User | null>(null);
  readonly currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private storageService: StorageService
  ) {
    this.loadStoredUser();
  }

  login(email: string, password: string): Observable<{ user: User; token: string }> {
    this.clearSession();
    return this.http
      .post<{ user: User; token: string }>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        // Bounded wait: without this, an unreachable/hanging backend leaves the
        // login button waiting indefinitely with no feedback — indistinguishable
        // from a frozen UI.
        timeout(15000),
        tap((response) => {
          this.storageService.setItem('token', response.token);
          this.currentUserSubject.next(response.user);
        })
      );
  }

  logout(): Observable<void> {
    const request$ = this.http.post<void>(`${this.apiUrl}/logout`, {});
    this.clearSession();
    return request$;
  }

  updateProfile(payload: ProfileUpdatePayload): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/user`, payload)
      .pipe(tap((user) => this.currentUserSubject.next(user)));
  }

  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/user`).pipe(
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
    this.currentUserSubject.next(user);
  }

  get token(): string | null {
    return this.storageService.getItem('token');
  }

  get isLoggedIn(): boolean {
    return !!this.token;
  }

  clearSession(): void {
    this.storageService.removeItem('token');
    this.currentUserSubject.next(null);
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

  private loadStoredUser(): void {
    if (this.token) {
      this.getCurrentUser().subscribe();
    }
  }
}
