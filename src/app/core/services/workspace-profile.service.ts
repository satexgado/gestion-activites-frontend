import { Injectable, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { User } from '../models/auth/user.model';
import { environment } from '../../../environments/environment';

export interface DashboardWidgetMeta {
  key: string;
  label: string;
  category: 'kpi' | 'section';
  /** Admin module's sole gate — see AuthService.isFullAccess. Omitted for widgets visible to everyone with dashboard access. */
  requiresFullAccess?: boolean;
}

/** Every widget the dashboard's widget builder can show — see DashboardComponent. */
export const DASHBOARD_WIDGET_CATALOG: DashboardWidgetMeta[] = [
  { key: 'kpi-dossiers', label: 'Dossiers actifs', category: 'kpi' },
  { key: 'kpi-clients', label: 'Clients', category: 'kpi' },
  { key: 'kpi-vehicules', label: 'Véhicules', category: 'kpi' },
  { key: 'statusChart', label: 'Dossiers par statut', category: 'section' },
  { key: 'priorityList', label: 'À traiter en priorité', category: 'section' },
  { key: 'todayActions', label: 'À traiter aujourd\'hui', category: 'section' },
  { key: 'recentItems', label: 'Reprendre où j\'en étais', category: 'section' },
  { key: 'dossierVolume', label: 'Volume de dossiers', category: 'section' },
  { key: 'agentWorkload', label: 'Charge par agent', category: 'section', requiresFullAccess: true },
];

/** Priority key (from the welcome-setup chip picker) -> widget keys it should pull to the front by default. */
const PRIORITY_WIDGET_MAP: Record<string, string[]> = {
  dossiers: ['kpi-dossiers', 'priorityList'],
  vehicules: ['kpi-vehicules'],
  statistiques: ['statusChart'],
};

/**
 * Workspace setup (agency name + priority modules) and dashboard widget layout —
 * server-persisted per user (PATCH /api/user/workspace-preferences), same precedent as
 * OnboardingService, so it follows the user across devices instead of living in
 * localStorage (which used to be shared across every account on the same browser).
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceProfileService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = environment.apiUrl;

  private readonly currentUser = toSignal(this.authService.currentUser$);
  private readonly prefs = computed(() => this.currentUser()?.workspacePreferences ?? null);

  readonly configured = computed(() => this.prefs()?.configured ?? false);
  readonly agencyName = computed(() => this.prefs()?.agencyName ?? '');
  readonly priorities = computed(() => this.prefs()?.priorities ?? []);
  readonly dashboardLayout = computed(() => this.prefs()?.dashboardLayout ?? null);

  /** Falls back to a priority-derived default until the user manually customizes the widget builder at least once. */
  readonly effectiveWidgets = computed(() => this.dashboardLayout()?.widgets ?? this.defaultWidgetOrder(this.priorities()));

  /** All widgets visible by default (removing one is a manual-only action), matching priorities pulled to the front.
   * Full-access-only widgets (e.g. "Charge par agent") are excluded entirely for other roles, not just hidden. */
  defaultWidgetOrder(priorities: string[]): string[] {
    const boosted = priorities.flatMap((priority) => PRIORITY_WIDGET_MAP[priority] ?? []);
    const catalogKeys = DASHBOARD_WIDGET_CATALOG.filter((w) => !w.requiresFullAccess || this.authService.isFullAccess).map(
      (w) => w.key
    );
    return [...new Set([...boosted, ...catalogKeys])];
  }

  complete(agencyName: string, priorities: string[]): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/user/workspace-preferences`, { agencyName, priorities })
      .pipe(tap((user) => this.authService.setCurrentUser(user)));
  }

  updateWidgets(widgets: string[]): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/user/workspace-preferences`, { dashboardLayout: { widgets } })
      .pipe(tap((user) => this.authService.setCurrentUser(user)));
  }

  resetDashboardLayout(): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/user/workspace-preferences`, { dashboardLayout: null })
      .pipe(tap((user) => this.authService.setCurrentUser(user)));
  }
}
