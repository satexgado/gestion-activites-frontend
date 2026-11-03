import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { debouncedAction } from '../../../core/utils/debounced-action.util';
import { Subscription } from 'rxjs';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { PreviewDrawerComponent } from '../../../shared/ui/preview-drawer/preview-drawer.component';
import { DossierService } from '../data/dossier.service';
import { Dossier, DossierFilter, DossierStatus, FinancialStatus } from '../../../core/models/dossier/dossier.model';
import { DOSSIER_STATUS_LABELS, AppRouteData } from '../../../core/config/route-data.types';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import {
  DisplayFinancialStatus,
  PRIX_NON_DEFINI,
  displayFinancialStatusLabel,
  dossierFinancialBadge,
  dossierFinancialSummary,
} from '../../../core/utils/financial-status.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { UndoToastService } from '../../../shared/ui/undo-toast/undo-toast.service';
import { DeferredDeleteService } from '../../../core/services/deferred-delete.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { AdminUserService } from '../../admin/users/data/admin-user.service';
import { AdminUser } from '../../../core/models/admin/admin-user.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsOfflineBannerComponent } from '../../../design-system/ui/ds-offline-banner/ds-offline-banner.component';
import { DsDropdownMenuComponent } from '../../../design-system/ui/ds-dropdown-menu/ds-dropdown-menu.component';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { OfflineReadCacheService } from '../../../core/services/offline-read-cache.service';
import { isNetworkFailure } from '../../../core/utils/http-network-failure.util';
import { OfflineDossier, redactDossierFinancials } from '../../../core/utils/dossier-offline-redact.util';
import { ScrollMemoryService } from '../../../core/services/scroll-memory.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';

/** "Statut financier" filter options — reuses displayFinancialStatusLabel() (single source for
 * these labels, shared with facturation-card.component.ts) rather than a fourth copy of the
 * strings, unlike frais-dossier-list.component.ts's own STATUS_FILTERS which abbreviates. */
const FINANCIAL_STATUS_FILTERS: { value: DisplayFinancialStatus | ''; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: FinancialStatus.Paye, label: displayFinancialStatusLabel(FinancialStatus.Paye) },
  { value: FinancialStatus.PartiellementPaye, label: displayFinancialStatusLabel(FinancialStatus.PartiellementPaye) },
  { value: FinancialStatus.Impaye, label: displayFinancialStatusLabel(FinancialStatus.Impaye) },
  { value: PRIX_NON_DEFINI, label: displayFinancialStatusLabel(PRIX_NON_DEFINI) },
];

/** Dossier row with client/vehicle names resolved up front — never looked up imperatively at render time (see load(), and the NG0100 bug this avoids in vehicle-list). */
interface DossierRow extends Dossier {
  clientName: string;
  vehicleLabel: string;
  processTemplateLabel: string;
  etapeLabel: string;
}

/** Bloc 3 PWA — money fields never enter the offline snapshot (persistence is what matters: they may be shown live from memory, but are redacted before being saved). */
interface DossierListSnapshot {
  rows: OfflineDossier<DossierRow>[];
  meta: PaginationMeta | null;
}

@Component({
  selector: 'app-dossier-list',
  imports: [
    RouterLink,
    DatePipe,
    EmptyStateComponent,
    PreviewDrawerComponent,
    DsCardComponent,
    DsBadgeComponent,
    DsPaginationComponent,
    DsOfflineBannerComponent,
    DsDropdownMenuComponent,
  ],
  templateUrl: './dossier-list.component.html',
  styleUrl: './dossier-list.component.scss',
})
export class DossierListComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  protected readonly router = inject(Router);
  private readonly dossierService = inject(DossierService);
  private readonly userService = inject(AdminUserService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly scrollMemory = inject(ScrollMemoryService);
  /** Same per-status/vehicle scoping as offlineCacheKey — "Dossiers actifs" and "Finalisés" must never share a scroll position. */
  private scrollKey = 'dossier-list';
  private readonly importExportService = inject(ImportExportService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly undoToast = inject(UndoToastService);
  private readonly deferredDelete = inject(DeferredDeleteService);
  private readonly offlineCache = inject(OfflineReadCacheService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  /** Bloc 3 PWA — true once a load falls back to the last known snapshot after a network failure. */
  protected readonly offlineMode = signal(false);
  protected readonly offlineSyncedAt = signal<Date | null>(null);
  /** Scoped to the route (Actifs vs Finalisés vs vehicle_id-filtered) so one screen's snapshot never leaks into another's. */
  private offlineCacheKey = 'dossiers-list';

  /** Live rows carry the money fields (the status-financier badge reads them); rows restored from the offline snapshot are redacted — see financialBadge(). */
  protected readonly rows = signal<(DossierRow | OfflineDossier<DossierRow>)[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly title = signal('Dossiers');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly statusVariant = dossierStatusVariant;
  /** Null for cancelled/rejected dossiers and for rows restored offline (no money in the snapshot) — then no badge is shown. */
  protected readonly financialBadge = dossierFinancialBadge;
  /** "Facturation" section of the quick-preview drawer — null (no section) under the same rules as the badge. */
  protected readonly financialSummary = dossierFinancialSummary;
  protected readonly formatFcfa = formatFcfa;

  /** Fixed-length placeholder array for skeleton rows/cards while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  protected readonly filtersOpen = signal(false);
  protected readonly statusFilter = signal<DossierStatus | ''>('');
  protected readonly assigneeFilter = signal<number | ''>('');
  protected readonly financialStatusFilter = signal<DisplayFinancialStatus | ''>('');
  protected readonly financialStatusFilters = FINANCIAL_STATUS_FILTERS;
  protected readonly processTemplateFilter = signal<number | ''>('');
  protected readonly etapeFilter = signal<string>('');
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  /** Étapes of the currently-selected Démarche — the Étape filter select is only shown/relevant
   * once a specific process template is chosen (see dossier-list.component.html). */
  protected readonly currentEtapes = computed(
    () => this.processTemplates().find((t) => t.id === this.processTemplateFilter())?.etapes ?? []
  );
  protected readonly assignableUsers = signal<AdminUser[]>([]);
  protected readonly activeFilterCount = computed(
    () =>
      (this.statusFilter() ? 1 : 0) +
      (this.assigneeFilter() ? 1 : 0) +
      (this.financialStatusFilter() ? 1 : 0) +
      (this.processTemplateFilter() ? 1 : 0) +
      (this.etapeFilter() ? 1 : 0)
  );
  protected readonly DOSSIER_STATUS_OPTIONS = Object.entries(DOSSIER_STATUS_LABELS) as [DossierStatus, { label: string }][];

  /** The status scope from the route tab (Actifs/Finalisés) — restored when the Statut filter is cleared. */
  private routeStatus: DossierStatus | 'active' | 'completed' | undefined;

  /** No fetch needed — the row already carries every field the preview shows (list response). */
  protected readonly previewOpen = signal(false);
  protected readonly exporting = signal(false);
  protected readonly previewDossier = signal<DossierRow | OfflineDossier<DossierRow> | null>(null);

  private filter: DossierFilter = { page: 1, per_page: 10 };

  ngOnInit(): void {
    const data = this.route.snapshot.data as AppRouteData;
    this.title.set(data.title ?? 'Dossiers');
    // Optional incoming filter (Bloc 8 — Détail véhicule "Voir tous les dossiers de ce véhicule").
    const vehicleId = Number(this.route.snapshot.queryParamMap.get('vehicle_id')) || undefined;
    this.routeStatus = data.dossierStatus;
    this.filter = { ...this.filter, status: data.dossierStatus, vehicle_id: vehicleId };
    this.offlineCacheKey = `dossiers-list:${data.dossierStatus ?? 'all'}:${vehicleId ?? 'none'}`;
    this.scrollKey = this.offlineCacheKey;

    // admin/users is admin-only server-side (Admin\UserController::index -> hasFullAccess()) —
    // only fetch it, and only show the Agent assigné filter field, for full-access users.
    if (this.authService.isFullAccess) {
      this.userService.list({ per_page: 100 }).subscribe((users) => {
        this.assignableUsers.set(users.data.filter((u) => u.role !== 'client'));
      });
    }

    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => {
      this.processTemplates.set(response.data);
    });

    this.load(true);
  }

  /** Bloc I — remembers scroll position for up to 10 minutes so returning from a detail screen doesn't reset to the top. */
  ngOnDestroy(): void {
    this.scrollMemory.save(this.scrollKey, window.scrollY);
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.runSearch();
  }

  /** One request ~250 ms after the last keystroke, not one per keystroke. */
  private readonly runSearch = debouncedAction(() => {
    const value = this.search();
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  });

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected onSortFieldChange(field: string): void {
    this.sortField.set(field || null);
    this.sortDirection.set('asc');
    this.filter = { ...this.filter, sort: field || undefined, direction: field ? 'asc' : undefined, page: 1 };
    this.load();
  }

  protected toggleSortDirection(): void {
    const next = this.sortDirection() === 'asc' ? 'desc' : 'asc';
    this.sortDirection.set(next);
    this.filter = { ...this.filter, direction: next };
    this.load();
  }

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((v) => !v);
  }

  protected onStatusFilterChange(value: string): void {
    this.statusFilter.set(value as DossierStatus | '');
    this.applyFilters();
  }

  protected onAssigneeFilterChange(value: string): void {
    this.assigneeFilter.set(value === '' ? '' : Number(value));
    this.applyFilters();
  }

  protected onFinancialStatusFilterChange(value: string): void {
    this.financialStatusFilter.set(value as DisplayFinancialStatus | '');
    this.applyFilters();
  }

  protected onProcessTemplateFilterChange(value: string): void {
    this.processTemplateFilter.set(value ? Number(value) : '');
    // Changing (or clearing) the Démarche invalidates whatever Étape was selected — étape codes
    // are only meaningful within the process template they belong to.
    this.etapeFilter.set('');
    this.applyFilters();
  }

  protected onEtapeFilterChange(value: string): void {
    this.etapeFilter.set(value);
    this.applyFilters();
  }

  protected clearFilters(): void {
    this.statusFilter.set('');
    this.assigneeFilter.set('');
    this.financialStatusFilter.set('');
    this.processTemplateFilter.set('');
    this.etapeFilter.set('');
    this.applyFilters();
  }

  private applyFilters(): void {
    const assignee = this.assigneeFilter();
    this.filter = {
      ...this.filter,
      status: this.statusFilter() || this.routeStatus,
      assignee_id: assignee === '' ? undefined : assignee,
      financial_status: this.financialStatusFilter() || undefined,
      process_template_id: this.processTemplateFilter() || undefined,
      etape_courante: this.etapeFilter() || undefined,
      page: 1,
    };
    this.load();
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (this.filtersOpen() && target instanceof Node && !this.filtersRef?.nativeElement.contains(target)) {
      this.filtersOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.filtersOpen.set(false);
  }

  protected openDossierPreview(dossier: DossierRow | OfflineDossier<DossierRow>): void {
    this.previewDossier.set(dossier);
    this.previewOpen.set(true);
  }

  protected closePreview(): void {
    this.previewOpen.set(false);
  }

  protected onExportExcel(): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.exporting.set(true);
    this.importExportService
      .exportData('dossiers', this.filter)
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe((blob) => {
        downloadBlob(blob, 'dossiers_export.xlsx');
      });
  }

  protected onExportAll(): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.exporting.set(true);
    this.importExportService
      .exportData('dossiers', {}, true)
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe((blob) => {
        downloadBlob(blob, 'dossiers_export.xlsx');
      });
  }

  /** Bloc 3 PWA — explicit message rather than a silent failure once a write action is attempted while serving the offline snapshot. */
  private blockIfOffline(): boolean {
    if (this.offlineMode()) {
      this.notifications.error('Action indisponible hors-ligne — reconnectez-vous pour effectuer cette action.');
    }
    return this.offlineMode();
  }

  /** Mirrors DossierController::destroy()'s guard (paiements OR dépenses) — one message at a
   * time, same convention as role-list's userCount tooltip. Narrow Pick<> (not the full Dossier)
   * so it also accepts OfflineDossier<DossierRow> rows — same reason deleteDossier() below only
   * takes Pick<Dossier, 'id' | 'reference'>. */
  protected deleteBlockedReason(d: Pick<Dossier, 'paiementsCount' | 'depensesCount' | 'statut'>): string | null {
    if (d.paiementsCount) return 'Ce dossier a des paiements enregistrés — ne peut pas être supprimé';
    if (d.depensesCount) return 'Ce dossier a des dépenses enregistrées — ne peut pas être supprimé';
    if (d.statut === DossierStatus.Finalise && !this.authService.isFullAccess) {
      return 'Ce dossier est finalisé — seul un administrateur peut le supprimer.';
    }
    return null;
  }

  protected deleteDossier(dossier: Pick<Dossier, 'id' | 'reference'>): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.confirmDialog
      .confirm({
        title: 'Supprimer le dossier',
        message: `Supprimer le dossier "${dossier.reference}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        const svc = this.dossierService;
        this.deferredDelete.scheduleListDeletion({
          rows: this.rows,
          match: (r) => r.id === dossier.id,
          key: `dossiers:${dossier.id}`,
          message: `Dossier ${dossier.reference} supprimé.`,
          delete$: () => svc.delete(dossier.id),
          onDeleted: () => this.load(),
          onError: (err) => this.notifications.error((err as HttpErrorResponse).error?.message ?? 'Impossible de supprimer ce dossier.'),
        });
      });
  }

  private loadSub?: Subscription;

  private load(restoreScroll = false): void {
    this.loading.set(true);
    // Client/vehicle/processTemplate come straight from the eager-loaded resource
    // fields (see DossierController@index) — no separate bulk fetches needed.
    this.loadSub?.unsubscribe();
    this.loadSub = this.dossierService.list(this.filter).subscribe({
      next: (dossiers) => {
        const rows: DossierRow[] = dossiers.data
          .map((d) => ({
            ...d,
            clientName: d.client?.displayName ?? `Client #${d.clientId}`,
            vehicleLabel: d.vehicle ? `${d.vehicle.marque} ${d.vehicle.modele}` : `Véhicule #${d.vehicleId}`,
            processTemplateLabel: d.processTemplate?.label ?? `Modèle #${d.processTemplateId}`,
            etapeLabel: d.processTemplate?.etapes?.find((e) => e.code === d.etapeCourante)?.label ?? d.etapeCourante,
          }))
          .filter((r) => !this.undoToast.isPending(`dossiers:${r.id}`));
        this.rows.set(rows);
        this.meta.set(dossiers.meta);
        this.loading.set(false);
        this.offlineMode.set(false);
        // Money is shown from memory but never persisted: the snapshot is redacted row by row.
        this.offlineCache.save<DossierListSnapshot>(this.offlineCacheKey, { rows: rows.map((r) => redactDossierFinancials(r)), meta: dossiers.meta });
        if (restoreScroll) {
          const savedScrollTop = this.scrollMemory.restore(this.scrollKey);
          if (savedScrollTop !== null) {
            setTimeout(() => window.scrollTo({ top: savedScrollTop }));
          }
        }
      },
      error: (err) => {
        this.loading.set(false);
        if (!isNetworkFailure(err)) {
          return;
        }
        const snapshot = this.offlineCache.get<DossierListSnapshot>(this.offlineCacheKey);
        if (!snapshot) {
          return;
        }
        this.rows.set(snapshot.data.rows);
        this.meta.set(snapshot.data.meta);
        this.offlineMode.set(true);
        this.offlineSyncedAt.set(snapshot.syncedAt);
      },
    });
  }
}
