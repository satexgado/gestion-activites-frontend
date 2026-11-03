import { Component, DestroyRef, ElementRef, HostListener, ViewChild, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { debouncedAction } from '../../../core/utils/debounced-action.util';
import { Subscription } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import { catchError, of } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsDropdownMenuComponent } from '../../../design-system/ui/ds-dropdown-menu/ds-dropdown-menu.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { DossierRowComponent } from '../dossier-row/dossier-row.component';
import { DossierCardComponent } from '../dossier-card/dossier-card.component';
import { ActionWorkstationComponent } from '../by-action/action-workstation.component';
import { StorageService } from '../../../core/services/storage.service';
import { DossierPriorityActionId } from '../../../core/utils/dossier-priority-action.util';
import { DossierDetailPanelComponent } from '../dossier-detail-panel/dossier-detail-panel.component';
import { DossierDetailContentComponent } from '../dossier-detail-content/dossier-detail-content.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { NouveauDossierModalComponent } from '../nouveau-dossier-modal/nouveau-dossier-modal.component';
import { AssignDossierModalComponent } from '../assign-dossier-modal/assign-dossier-modal.component';
import { ChangeEtapeModalComponent } from '../change-etape-modal/change-etape-modal.component';
import { DossierService } from '../../dossiers/data/dossier.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { AdminUserService } from '../../admin/users/data/admin-user.service';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { Dossier, DossierFilter, DossierStatus, FinancialStatus } from '../../../core/models/dossier/dossier.model';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { MONTHS } from '../../../core/config/months';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { DisplayFinancialStatus, PRIX_NON_DEFINI, displayFinancialStatusLabel } from '../../../core/utils/financial-status.util';

/** Vue « État » par défaut : les dossiers actifs plus les finalisés qui ont encore un reste à payer
 * (backend : Dossier::scopeToProcess()). */
const DEFAULT_STATUS_VIEW = 'a_traiter';

/** "Statut financier" filter options — voir dossier-list.component.ts pour la même constante
 * (pas de fichier utilitaire partagé entre les deux écrans de filtres). */
const FINANCIAL_STATUS_FILTERS: { value: DisplayFinancialStatus | ''; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: FinancialStatus.Paye, label: displayFinancialStatusLabel(FinancialStatus.Paye) },
  { value: FinancialStatus.PartiellementPaye, label: displayFinancialStatusLabel(FinancialStatus.PartiellementPaye) },
  { value: FinancialStatus.Impaye, label: displayFinancialStatusLabel(FinancialStatus.Impaye) },
  { value: PRIX_NON_DEFINI, label: displayFinancialStatusLabel(PRIX_NON_DEFINI) },
];

/** The dense table (~600px of columns) plus the permanent 326px detail panel need this much width
 * in the page itself — below it the page switches to the card lane, whatever the device. Measured
 * on the page container (not the viewport) so a phone in landscape, a tablet, or a narrow window
 * with the sidebar open all fall back to cards instead of a squeezed table. */
const COMPACT_BELOW_PX = 930;

/**
 * "Poste de travail" — master-detail work queue (NOT a Kanban board — see plan doc "Trouvaille
 * critique" / "Reformulation du nom/de l'architecture"). Wide: dense table + permanent right
 * detail panel. Compact: card list + bottom sheet. Only the active lane is rendered (never both,
 * so a selection never instantiates two detail components), chosen from the page container's
 * measured width — see COMPACT_BELOW_PX.
 */
@Component({
  selector: 'app-poste-de-travail-page',
  imports: [
    NgTemplateOutlet,
    EmptyStateComponent,
    DsPaginationComponent,
    DsDropdownMenuComponent,
    DossierRowComponent,
    DossierCardComponent,
    ActionWorkstationComponent,
    DossierDetailPanelComponent,
    DossierDetailContentComponent,
    ModalShellComponent,
    NouveauDossierModalComponent,
    AssignDossierModalComponent,
    ChangeEtapeModalComponent,
  ],
  templateUrl: './poste-de-travail-page.component.html',
  styleUrl: './poste-de-travail-page.component.scss',
})
export class PosteDeTravailPageComponent {
  private readonly dossierService = inject(DossierService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly adminUserService = inject(AdminUserService);
  private readonly importExportService = inject(ImportExportService);
  protected readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  protected readonly Permission = Permission;

  private readonly storage = inject(StorageService);

  /** "Par dossier" (master-detail on dossiers) or "Par action" (work queues) — remembered per user. */
  protected readonly mode = signal<'dossier' | 'action'>(this.storage.getItem(this.modeStorageKey()) === 'action' ? 'action' : 'dossier');

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;
  @ViewChild('pageRef', { static: true }) private readonly pageRef!: ElementRef<HTMLElement>;
  private readonly destroyRef = inject(DestroyRef);

  /** null until the first measurement (one frame after the first render) — neither lane renders
   * before that, so no wrong-lane flash and no throwaway instances. */
  protected readonly compact = signal<boolean | null>(null);

  protected readonly rows = signal<Dossier[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly exporting = signal(false);
  /** Fixed-length placeholder array for skeleton rows/cards while loading() — même convention que
   * dossier-list.component.ts/client-list.component.ts. */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');
  protected readonly filtersOpen = signal(false);

  protected readonly statusFilter = signal<string>(DEFAULT_STATUS_VIEW);
  protected readonly processTemplateFilter = signal<number | ''>('');
  protected readonly etapeFilter = signal<string>('');
  protected readonly assigneeFilter = signal<number | ''>('');
  protected readonly monthFilter = signal<number | ''>('');
  protected readonly yearFilter = signal<number | ''>('');
  protected readonly financialStatusFilter = signal<DisplayFinancialStatus | ''>('');
  protected readonly financialStatusFilters = FINANCIAL_STATUS_FILTERS;

  protected readonly activeFilterCount = computed(
    () =>
      (this.statusFilter() !== DEFAULT_STATUS_VIEW ? 1 : 0) +
      (this.processTemplateFilter() ? 1 : 0) +
      (this.etapeFilter() ? 1 : 0) +
      (this.assigneeFilter() ? 1 : 0) +
      (this.monthFilter() ? 1 : 0) +
      (this.yearFilter() ? 1 : 0) +
      (this.financialStatusFilter() ? 1 : 0)
  );

  protected readonly statusOptions = Object.entries(DOSSIER_STATUS_LABELS).map(([value, cfg]) => ({ value, label: cfg.label }));
  protected readonly months = MONTHS;
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  /** Étapes of the currently-selected Démarche — the Étape filter select is only shown/relevant
   * once a specific process template is chosen (see poste-de-travail-page.component.html). */
  protected readonly currentEtapes = computed(
    () => this.processTemplates().find((t) => t.id === this.processTemplateFilter())?.etapes ?? []
  );
  protected readonly assignableUsers = signal<{ id: number; name: string }[]>([]);
  protected readonly years = computed(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 7 }, (_, i) => current + 1 - i);
  });

  protected readonly selectedDossierId = signal<number | null>(null);
  protected readonly selectedDossier = computed(() => this.rows().find((d) => d.id === this.selectedDossierId()) ?? null);

  protected readonly checked = signal<Set<number>>(new Set());
  protected readonly checkedDossiers = computed(() => this.rows().filter((d) => this.checked().has(d.id)));
  /** Bulk Assigner/Changer d'étape require dossiers:write, but any checked dossier that's déjà
   * finalisé needs full access — mirrors DossierPolicy::manage() server-side. */
  protected readonly checkedHasFinalise = computed(() => this.checkedDossiers().some((d) => d.statut === DossierStatus.Finalise));
  protected readonly finaliseBlockedTitle = 'Un ou plusieurs dossiers sélectionnés sont finalisés — seul un administrateur peut agir dessus.';
  protected readonly checkedIds = computed(() => this.checkedDossiers().map((d) => d.id));

  protected readonly mobileDetailOpen = signal(false);
  protected readonly nouveauDossierModalOpen = signal(false);
  protected readonly nouveauDossierPrefillClientId = signal<number | null>(null);
  protected readonly bulkAssignModalOpen = signal(false);
  protected readonly bulkChangeEtapeModalOpen = signal(false);

  private filter: DossierFilter = { page: 1, per_page: 20, status: DEFAULT_STATUS_VIEW };

  constructor() {
    afterNextRender(() => {
      const apply = (width: number) => {
        const isCompact = width < COMPACT_BELOW_PX;
        if (isCompact !== this.compact()) {
          this.compact.set(isCompact);
          // The bottom sheet only exists in the compact lane.
          if (!isCompact) this.mobileDetailOpen.set(false);
        }
      };
      // Synchronous first read (the observer's first callback only lands with the next paint);
      // the observer then follows every later resize — window, sidebar toggle, rotation.
      apply(this.pageRef.nativeElement.getBoundingClientRect().width);
      const observer = new ResizeObserver((entries) => apply(entries[0].contentRect.width));
      observer.observe(this.pageRef.nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });

    effect(() => {
      const id = this.pendingPiecesScroll();
      if (id === null || this.selectedDossierId() !== id || !this.selectedDossierLoaded()) return;
      this.pendingPiecesScroll.set(null);
      setTimeout(() => document.getElementById(`pdt-pieces-${id}`)?.scrollIntoView({ behavior: 'smooth' }), 50);
    });

    this.load();
    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => this.processTemplates.set(response.data));
    // assignableUsers is only ever rendered by the "Agent" filter's isFullAccess branch (the
    // non-full-access branch below it uses "Assignés à moi" instead, no user list needed) — so
    // skip the fetch entirely for anyone else. GET /api/admin/users is full-access/dossiers:assign
    // -gated (see AdminUserController::index()); a non-full-access agent would otherwise 403 here
    // on every Poste de travail visit for data their own template never uses. Same fix as
    // assign-dossier-modal.component.ts's constructor.
    if (this.authService.isFullAccess) {
      this.adminUserService
        .list({ per_page: 100 })
        .pipe(catchError(() => of({ data: [], meta: { current_page: 1, last_page: 1, per_page: 0, total: 0 } })))
        .subscribe((response) => {
          this.assignableUsers.set(response.data.filter((u) => u.role !== 'client').map((u) => ({ id: u.id, name: u.name })));
        });
    }
  }

  private modeStorageKey(): string {
    return `poste-de-travail:mode:${this.authService.currentUser?.id ?? 'anonymous'}`;
  }

  protected setMode(mode: 'dossier' | 'action'): void {
    this.mode.set(mode);
    this.storage.setItem(this.modeStorageKey(), mode);
    this.filtersOpen.set(false);
    this.mobileDetailOpen.set(false);
  }

  private loadSub?: Subscription;

  private load(): void {
    this.loading.set(true);
    // A fresh list fetch always returns the abbreviated (no documents/paiements/depenses) shape
    // — any row previously upgraded to the full shape via loadFullDossier() must be re-fetched
    // again on next selection, never trusted as still-fresh.
    this.loadedDossierIds.set(new Set());
    this.loadSub?.unsubscribe();
    this.loadSub = this.dossierService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Impossible de charger la liste des dossiers.');
      },
    });
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.runSearch();
  }

  /** One request ~250 ms after the last keystroke, not one per keystroke. */
  private readonly runSearch = debouncedAction(() => {
    const value = this.search();
    this.filter = { ...this.filter, search: value || undefined, page: 1 };
    this.load();
  });

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected onSortFieldChange(value: string): void {
    this.sortField.set(value || null);
    this.sortDirection.set('asc');
    this.applyFilters();
  }

  protected toggleSortDirection(): void {
    this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    this.applyFilters();
  }

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((v) => !v);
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

  protected onStatusFilterChange(value: string): void {
    this.statusFilter.set(value);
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

  protected onAssigneeFilterChange(value: string): void {
    this.assigneeFilter.set(value ? Number(value) : '');
    this.applyFilters();
  }

  protected onMonthFilterChange(value: string): void {
    this.monthFilter.set(value ? Number(value) : '');
    this.applyFilters();
  }

  protected onYearFilterChange(value: string): void {
    this.yearFilter.set(value ? Number(value) : '');
    this.applyFilters();
  }

  protected onFinancialStatusFilterChange(value: string): void {
    this.financialStatusFilter.set(value as DisplayFinancialStatus | '');
    this.applyFilters();
  }

  protected clearFilters(): void {
    this.statusFilter.set(DEFAULT_STATUS_VIEW);
    this.processTemplateFilter.set('');
    this.etapeFilter.set('');
    this.assigneeFilter.set('');
    this.monthFilter.set('');
    this.yearFilter.set('');
    this.financialStatusFilter.set('');
    this.applyFilters();
  }

  private applyFilters(): void {
    this.filter = {
      ...this.filter,
      page: 1,
      status: this.statusFilter() as DossierFilter['status'],
      process_template_id: this.processTemplateFilter() || undefined,
      etape_courante: this.etapeFilter() || undefined,
      assignee_id: this.assigneeFilter() || undefined,
      month: this.monthFilter() || undefined,
      year: this.yearFilter() || undefined,
      financial_status: this.financialStatusFilter() || undefined,
      sort: this.sortField() ?? undefined,
      direction: this.sortDirection(),
    };
    this.load();
  }

  // ---- Selection ----

  /** The list row (DossierController::index()) never eager-loads `documents`/`paiements`/
   * `depenses` — only the lightweight counts needed for the priority-action logic (see
   * DossierController::index withCount). Selecting a dossier fetches the full record
   * (DossierController::show()) and patches it into `rows()`, exactly like dossier-detail
   * itself always does on load — the detail panel/sheet must never render pieces/paiements
   * off the truncated list shape. */
  protected selectRow(id: number): void {
    this.selectedDossierId.set(id);
    this.loadFullDossier(id);
  }

  protected openMobileDetail(id: number, action?: DossierPriorityActionId): void {
    this.selectedDossierId.set(id);
    this.mobileDetailOpen.set(true);
    this.loadFullDossier(id);
    // The card's footer band names an action; the piece actions are "go to the Pièces section" —
    // do that for the user instead of leaving them at the top of the sheet. The other actions
    // (payment, advance, confirm price…) need the full dossier and stay one tap away in the sheet.
    // Deferred until the full dossier is in: the section's position shifts when the skeletons are
    // replaced by the real buttons/pieces, so scrolling any earlier lands short.
    if (action === 'ajouterPiece' || action === 'validerPieces') {
      this.pendingPiecesScroll.set(id);
    }
  }

  private readonly pendingPiecesScroll = signal<number | null>(null);

  /** Reactive (unlike a plain Set) so selectedDossierLoaded below re-renders when it changes —
   * needed to gate the priority-action button on it and avoid the "flip" bug: the panel used to
   * render the abbreviated row's approximate priority immediately, then silently swap to the
   * precise étape-scoped one once loadFullDossier() resolved a moment later. */
  protected readonly loadedDossierIds = signal<Set<number>>(new Set());
  protected readonly selectedDossierLoaded = computed(
    () => this.selectedDossierId() !== null && this.loadedDossierIds().has(this.selectedDossierId()!)
  );

  private loadFullDossier(id: number): void {
    if (this.loadedDossierIds().has(id)) return;
    this.dossierService.get(id).subscribe((full) => {
      this.loadedDossierIds.update((ids) => new Set(ids).add(id));
      this.onDossierUpdated(full);
    });
  }

  protected toggleCheck(id: number): void {
    this.checked.update((set) => {
      const next = new Set(set);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  protected toggleAllChecked(): void {
    const allChecked = this.rows().length > 0 && this.rows().every((d) => this.checked().has(d.id));
    this.checked.set(allChecked ? new Set() : new Set(this.rows().map((d) => d.id)));
  }

  protected clearSelection(): void {
    this.checked.set(new Set());
  }

  // ---- Row/card mutation handlers — patch in place, never a full list reload ----

  protected onDossierUpdated(updated: Dossier): void {
    // Every source of this call (loadFullDossier's GET, and every DossierWorkflowService/
    // PaiementService/DossierAssignmentService mutation response) returns the full shape
    // (documents/paiements/depenses included) — safe to mark as loaded either way, avoiding a
    // redundant re-fetch right after a mutation already delivered fresh full data.
    this.loadedDossierIds.update((ids) => new Set(ids).add(updated.id));
    this.rows.update((rows) => rows.map((d) => (d.id === updated.id ? updated : d)));
  }

  protected onDossierDeleted(id: number): void {
    this.rows.update((rows) => rows.filter((d) => d.id !== id));
    this.checked.update((set) => {
      const next = new Set(set);
      next.delete(id);
      return next;
    });
    if (this.selectedDossierId() === id) {
      this.selectedDossierId.set(null);
      this.mobileDetailOpen.set(false);
    }
    this.notifications.success('Dossier supprimé.');
  }

  protected onBulkAssigned(updated: Dossier[]): void {
    updated.forEach((d) => this.onDossierUpdated(d));
    this.clearSelection();
  }

  protected onBulkEtapeChanged(updated: Dossier[]): void {
    updated.forEach((d) => this.onDossierUpdated(d));
    this.clearSelection();
  }

  // ---- Nouveau dossier ----

  protected openNouveauDossier(clientId: number | null = null): void {
    this.nouveauDossierPrefillClientId.set(clientId);
    this.nouveauDossierModalOpen.set(true);
  }

  protected onDossierCreated(dossier: Dossier): void {
    this.nouveauDossierModalOpen.set(false);
    this.rows.update((rows) => [dossier, ...rows]);
    this.meta.update((meta) => (meta ? { ...meta, total: meta.total + 1 } : meta));
    this.selectedDossierId.set(dossier.id);
    this.notifications.success('Dossier créé.');
  }

  // ---- Export ----

  protected onExportExcel(): void {
    this.exporting.set(true);
    this.importExportService
      .exportData('dossiers', this.filter)
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe({
        next: (blob) => downloadBlob(blob, 'dossiers_export.xlsx'),
        error: () => this.notifications.error("Impossible de générer l'export."),
      });
  }

  protected onExportAll(): void {
    this.exporting.set(true);
    this.importExportService
      .exportData('dossiers', {}, true)
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe({
        next: (blob) => downloadBlob(blob, 'dossiers_export.xlsx'),
        error: () => this.notifications.error("Impossible de générer l'export."),
      });
  }
}
