import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { EmptyStateComponent } from '../../../../shared';
import { ActivityLogService } from '../data/activity-log.service';
import { AdminUserService } from '../../users/data/admin-user.service';
import { ActivityLog, ActivityLogFilter } from '../../../../core/models/admin/activity-log.model';
import { AdminUser } from '../../../../core/models/admin/admin-user.model';
import { PaginationMeta } from '../../../../core/models/common/pagination.model';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent, DsBadgeVariant } from '../../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../../design-system/ui/ds-pagination/ds-pagination.component';

interface ActionGroup {
  group: string;
  actions: string[];
}

const GROUP_LABELS: Record<string, string> = {
  auth: 'Connexion',
  users: 'Utilisateurs',
  roles: 'Rôles',
  dossiers: 'Dossiers',
  clients: 'Clients',
  vehicles: 'Véhicules',
  documents: 'Documents',
  'document-types': 'Types de documents',
  'process-templates': 'Modèles de processus',
  'import-export': 'Import / Export',
  reporting: 'Statistiques et Analyse',
};

/** The verb half of every action slug currently written by ActivityLog::record() (backend) — see the grep-confirmed
 * full list across AuthController/ClientController/VehicleController/DossierController/DossierWorkflowController/
 * DossierDocumentController/PortalDossierController/DocumentTypeController/ProcessTemplateController/Admin\*. */
const VERB_LABELS: Record<string, string> = {
  created: 'Créé',
  updated: 'Modifié',
  deleted: 'Supprimé',
  'status-changed': 'Statut modifié',
  login: 'Connexion',
  logout: 'Déconnexion',
  'profile-updated': 'Profil mis à jour',
  advanced: 'Étape avancée',
  'self-assigned': 'Auto-assigné',
  reassigned: 'Réassigné',
  cancelled: 'Annulé',
  uploaded: 'Déposé',
  validated: 'Validé',
  'uploaded-by-client': 'Déposé par le client',
  'template-downloaded': 'Modèle téléchargé',
  analyzed: 'Analyse générée',
};

function actionLabel(action: string): string {
  const verb = action.split(':')[1] ?? action;
  return VERB_LABELS[verb] ?? verb.replace(/-/g, ' ');
}

function actionVariant(action: string): DsBadgeVariant {
  if (action.endsWith(':created')) return 'success';
  if (action.endsWith(':deleted')) return 'danger';
  if (action.includes('login')) return 'info';
  return 'neutral';
}

@Component({
  selector: 'app-activity-log-list',
  imports: [DatePipe, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsPaginationComponent],
  templateUrl: './activity-log-list.component.html',
  styleUrl: './activity-log-list.component.scss',
})
export class ActivityLogListComponent implements OnInit {
  private readonly activityLogService = inject(ActivityLogService);
  private readonly userService = inject(AdminUserService);

  protected readonly actionLabel = actionLabel;
  protected readonly actionVariant = actionVariant;

  protected readonly rows = signal<ActivityLog[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly actorFilter = signal('');
  protected readonly actionFilter = signal('');
  protected readonly dateFrom = signal('');
  protected readonly dateTo = signal('');
  protected readonly actors = signal<AdminUser[]>([]);
  protected readonly actionGroups = signal<ActionGroup[]>([]);

  /** Fixed-length placeholder array for skeleton rows while loading(). */
  protected readonly skeletonRows = Array.from({ length: 8 }, (_, i) => i);

  private filter: ActivityLogFilter = { page: 1, per_page: 15 };

  ngOnInit(): void {
    this.loading.set(true);
    forkJoin({
      logs: this.activityLogService.list(this.filter),
      actors: this.userService.list({ per_page: 100 }),
      actions: this.activityLogService.listActions(),
    }).subscribe({
      next: ({ logs, actors, actions }) => {
        this.rows.set(logs.data);
        this.meta.set(logs.meta);
        this.actors.set(actors.data);
        this.actionGroups.set(this.groupActions(actions.data));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  }

  protected onActorFilterChange(value: string): void {
    this.actorFilter.set(value);
    this.filter = { ...this.filter, actor_id: value ? Number(value) : undefined, page: 1 };
    this.load();
  }

  protected onActionFilterChange(value: string): void {
    this.actionFilter.set(value);
    this.filter = { ...this.filter, action: value || undefined, page: 1 };
    this.load();
  }

  protected onDateFromChange(value: string): void {
    this.dateFrom.set(value);
    this.filter = { ...this.filter, date_from: value || undefined, page: 1 };
    this.load();
  }

  protected onDateToChange(value: string): void {
    this.dateTo.set(value);
    this.filter = { ...this.filter, date_to: value || undefined, page: 1 };
    this.load();
  }

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected resetFilters(): void {
    this.search.set('');
    this.actorFilter.set('');
    this.actionFilter.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.filter = { page: 1, per_page: 15 };
    this.load();
  }

  private groupActions(actions: string[]): ActionGroup[] {
    const byGroup = new Map<string, string[]>();
    for (const action of actions) {
      const prefix = action.split(':')[0];
      byGroup.set(prefix, [...(byGroup.get(prefix) ?? []), action]);
    }
    return Array.from(byGroup.entries()).map(([prefix, groupActions]) => ({
      group: GROUP_LABELS[prefix] ?? prefix,
      actions: groupActions,
    }));
  }

  private load(): void {
    this.loading.set(true);
    this.activityLogService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
