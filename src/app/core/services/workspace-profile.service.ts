import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { User } from '../models/auth/user.model';
import { Permission } from '../models/auth/permission.enum';
import { environment } from '../../../environments/environment';

/** Picker-facing grouping only (for "Widgets disponibles") — unrelated to `category` below, which is a layout hint. */
export type DashboardWidgetGroup = 'indicateurs' | 'suivi-dossiers' | 'autres' | 'finances';

export const DASHBOARD_WIDGET_GROUP_LABELS: Record<DashboardWidgetGroup, string> = {
  indicateurs: 'Indicateurs clés',
  'suivi-dossiers': 'Suivi des dossiers',
  autres: 'Autres',
  finances: 'Finances',
};

export interface DashboardWidgetMeta {
  key: string;
  label: string;
  /** Layout hint: 'kpi' widgets are packed into a shared row, 'section' widgets are full-width. */
  category: 'kpi' | 'section';
  /** Picker grouping in "Widgets disponibles" — see DASHBOARD_WIDGET_GROUP_LABELS. */
  group: DashboardWidgetGroup;
  /** One-sentence explanation shown via the "?" help-tooltip next to the widget in the picker. */
  description: string;
  /** Admin module's sole gate — see AuthService.isFullAccess. Omitted for widgets visible to everyone with dashboard access. */
  requiresFullAccess?: boolean;
  /** Finer-grained gate than requiresFullAccess — same convention as the backend's own
   * requiredPermissions[] on DimensionDefinition/MetricDefinition/ReportColumn. Checked via
   * AuthService.hasPermission(), independent of (and can combine with) requiresFullAccess. */
  requiredPermission?: Permission;
  /** Pre-selected on first load and after "Réinitialiser". Everything else is opt-in via "Widgets disponibles". */
  defaultEnabled?: boolean;
}

/** Every widget the dashboard's widget builder can show — see DashboardComponent. */
export const DASHBOARD_WIDGET_CATALOG: DashboardWidgetMeta[] = [
  {
    key: 'kpi-dossiers',
    label: 'Dossiers actifs',
    category: 'kpi',
    group: 'indicateurs',
    description: "Affiche le nombre de dossiers actuellement actifs, avec l'évolution par rapport au mois dernier.",
    defaultEnabled: true,
  },
  {
    key: 'kpi-clients',
    label: 'Clients',
    category: 'kpi',
    group: 'indicateurs',
    description: 'Affiche le nombre total de clients et ceux ajoutés ce mois-ci.',
    defaultEnabled: true,
  },
  {
    key: 'kpi-vehicules',
    label: 'Véhicules',
    category: 'kpi',
    group: 'indicateurs',
    description: 'Affiche le nombre total de véhicules enregistrés, tous propriétaires confondus.',
    defaultEnabled: true,
  },
  {
    key: 'statusChart',
    label: 'Dossiers par statut',
    category: 'section',
    group: 'suivi-dossiers',
    description: 'Répartit les dossiers par étape (brouillon, en cours, finalisé...) pour repérer un goulot d\'étranglement en un coup d\'œil.',
    defaultEnabled: true,
  },
  {
    key: 'priorityList',
    label: 'À traiter en priorité',
    category: 'section',
    group: 'suivi-dossiers',
    description: "Liste les dossiers en attente d'action depuis le plus longtemps, à traiter en priorité.",
    defaultEnabled: true,
  },
  {
    key: 'todayActions',
    label: "À traiter aujourd'hui",
    category: 'section',
    group: 'suivi-dossiers',
    description: 'Regroupe les dossiers bloqués, les tarifs à revoir et les documents manquants qui demandent une action aujourd\'hui.',
  },
  {
    key: 'recentItems',
    label: "Reprendre où j'en étais",
    category: 'section',
    group: 'autres',
    description: 'Retrouve rapidement les derniers dossiers et clients consultés.',
  },
  {
    key: 'dossierVolume',
    label: 'Volume de dossiers',
    category: 'section',
    group: 'autres',
    description: 'Trace le volume de nouveaux dossiers créés sur les 14 derniers jours.',
  },
  {
    key: 'agentWorkload',
    label: 'Charge par agent',
    category: 'section',
    group: 'autres',
    description: 'Compare le nombre de dossiers en cours géré par chaque agent.',
    requiresFullAccess: true,
  },
  {
    key: 'kpi-marge',
    label: 'Marge ce mois-ci',
    category: 'kpi',
    group: 'indicateurs',
    description: "Affiche la marge (chiffre d'affaires moins dépenses) réalisée ce mois-ci.",
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'depensesParAgent',
    label: 'Dépenses par agent',
    category: 'section',
    group: 'finances',
    description: 'Compare le total des dépenses enregistrées par chaque agent.',
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'agedBalance',
    label: 'Balance âgée',
    category: 'section',
    group: 'finances',
    description: "Répartit le restant dû en tranches d'ancienneté (0-15 / 15-30 / 30-60 / +60 jours).",
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'topClients',
    label: 'Top 5 clients par encours',
    category: 'section',
    group: 'finances',
    description: 'Les 5 clients avec le plus de restant dû, du plus ancien au plus récent.',
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'margeParDemarche',
    label: 'Marge par démarche',
    category: 'section',
    group: 'finances',
    description: "Compare la marge moyenne de chaque type de démarche — en rouge sous le seuil de rentabilité paramétrable.",
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'depensesHorsNormes',
    label: 'Dépenses hors normes',
    category: 'section',
    group: 'finances',
    description: 'Écritures dont le montant dépasse de plus de 50% la moyenne du même libellé — signal de saisie potentiellement erronée.',
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'encaisseVsFacture',
    label: 'Encaissé vs facturé',
    category: 'section',
    group: 'finances',
    description: "Deux courbes sur 14 jours pour visualiser l'écart qui se creuse éventuellement entre facturé et encaissé.",
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'factureSparkline',
    label: 'Facturé (14 jours)',
    category: 'section',
    group: 'finances',
    description: 'Montant facturé par jour sur les 14 derniers jours.',
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'encaisseSparkline',
    label: 'Encaissé (14 jours)',
    category: 'section',
    group: 'finances',
    description: 'Montant encaissé par jour sur les 14 derniers jours.',
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'depenseSparkline',
    label: 'Dépensé (14 jours)',
    category: 'section',
    group: 'finances',
    description: 'Montant dépensé par jour sur les 14 derniers jours.',
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'relancesAFaire',
    label: 'Relances à faire',
    category: 'section',
    group: 'finances',
    description: "Dossiers en retard de paiement, triés par ancienneté, avec un raccourci pour appeler ou contacter le client par WhatsApp.",
    requiredPermission: Permission.DossiersRead,
  },
  {
    key: 'echeancesAVenir',
    label: 'Échéances documents à venir',
    category: 'section',
    group: 'autres',
    description: "Véhicules dont un document (carte grise, contrôle technique, assurance) expire dans les 30 prochains jours ou est déjà expiré, tous clients confondus.",
    requiredPermission: Permission.VehiclesRead,
  },
  {
    key: 'coherenceModeles',
    label: 'Cohérence des modèles de processus',
    category: 'section',
    group: 'autres',
    description: "Détecte les modèles de processus avec un code d'étape dupliqué, vide, ou une pièce requise dont le code d'étape ne correspond à aucune étape réelle.",
    requiresFullAccess: true,
  },
  {
    key: 'monActivite',
    label: 'Mon activité récente',
    category: 'section',
    group: 'autres',
    description: "Vos 10 dernières actions dans l'application (dossiers avancés, paiements enregistrés, documents validés…).",
  },
];

/**
 * Dashboard widget layout — server-persisted per user (PATCH /api/user/workspace-preferences),
 * same precedent as OnboardingService, so it follows the user across devices instead of living
 * in localStorage (which used to be shared across every account on the same browser).
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceProfileService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = environment.apiUrl;

  private readonly currentUser = toSignal(this.authService.currentUser$);
  private readonly prefs = computed(() => this.currentUser()?.workspacePreferences ?? null);

  readonly dashboardLayout = computed(() => this.prefs()?.dashboardLayout ?? null);
  readonly gettingStartedChecklistDismissed = computed(() => this.prefs()?.gettingStartedChecklistDismissed ?? false);

  /**
   * Set synchronously by updateWidgets()/resetDashboardLayout() before their PATCH is even
   * enqueued, cleared once that request's response is applied. Two "Ajouter" clicks fired
   * back-to-back both call in on the same tick — reading this first (instead of the last
   * server-confirmed `dashboardLayout`) makes effectiveWidgets() reflect the just-requested
   * state immediately, so the second call's payload is built on top of the first's, not on
   * stale pre-save data.
   */
  private readonly optimisticWidgets = signal<string[] | null>(null);

  /**
   * Every updateWidgets()/resetDashboardLayout() PATCH is appended here rather than fired
   * directly — the optimistic array above only fixes what each request's payload contains,
   * not what order their responses land in. Two concurrent PATCHes to the same endpoint can
   * resolve out of order over the network; whichever response arrives last unconditionally
   * overwrites `currentUser`, so an in-flight-but-earlier request finishing after a later one
   * would silently revert it. Chaining through this promise makes every PATCH wait for the
   * previous one's response before firing, so responses always land in request order.
   */
  private requestChain: Promise<void> = Promise.resolve();

  /** Falls back to the default widget set until the user manually customizes the widget builder at least once. */
  readonly effectiveWidgets = computed(() => this.optimisticWidgets() ?? this.dashboardLayout()?.widgets ?? this.defaultWidgetOrder());

  /** Widgets shown on first load and after "Réinitialiser" — everything else is opt-in only via "Widgets disponibles".
   * Full-access-only widgets (e.g. "Charge par agent") are excluded entirely for other roles, not just hidden. */
  defaultWidgetOrder(): string[] {
    return DASHBOARD_WIDGET_CATALOG.filter(
      (w) =>
        w.defaultEnabled &&
        (!w.requiresFullAccess || this.authService.isFullAccess) &&
        (!w.requiredPermission || this.authService.hasPermission(w.requiredPermission))
    ).map((w) => w.key);
  }

  updateWidgets(widgets: string[]): Observable<User> {
    this.optimisticWidgets.set(widgets);
    return this.enqueuePatch({ dashboardLayout: { widgets } });
  }

  resetDashboardLayout(): Observable<User> {
    this.optimisticWidgets.set(this.defaultWidgetOrder());
    return this.enqueuePatch({ dashboardLayout: null });
  }

  /** Persists closing the "Bien démarrer" checklist — see GettingStartedChecklistComponent. */
  dismissGettingStartedChecklist(): Observable<User> {
    return this.enqueuePatch({ gettingStartedChecklistDismissed: true });
  }

  /** Queues a PATCH behind whatever's already in flight — see requestChain above. Payload is a
   * partial of the workspace_preferences keys being updated; unlisted keys are left untouched
   * server-side (see AuthController::updateWorkspacePreferences' merge-not-replace logic). */
  private enqueuePatch(payload: {
    dashboardLayout?: { widgets: string[] } | null;
    gettingStartedChecklistDismissed?: boolean;
  }): Observable<User> {
    return new Observable<User>((subscriber) => {
      this.requestChain = this.requestChain.then(
        () =>
          new Promise<void>((resolveTurn) => {
            this.http.patch<User>(`${this.apiUrl}/user/workspace-preferences`, payload).subscribe({
              next: (user) => {
                this.authService.setCurrentUser(user);
                this.optimisticWidgets.set(null);
                subscriber.next(user);
              },
              error: (error) => {
                this.optimisticWidgets.set(null);
                subscriber.error(error);
                resolveTurn();
              },
              complete: () => {
                subscriber.complete();
                resolveTurn();
              },
            });
          })
      );
    });
  }
}
