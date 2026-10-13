import { Component, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { debouncedAction } from '../../../../core/utils/debounced-action.util';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsDropdownMenuComponent } from '../../../../design-system/ui/ds-dropdown-menu/ds-dropdown-menu.component';
import { ModalShellComponent } from '../../../../shared/ui/modal-shell/modal-shell.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { DossierService } from '../../../dossiers/data/dossier.service';
import { Dossier, DossierFilter } from '../../../../core/models/dossier/dossier.model';
import { PaginationMeta } from '../../../../core/models/common/pagination.model';
import { FinanceService, FraisDossierSummary } from '../data/finance.service';
import { formatFcfa } from '../../../../core/utils/currency.util';
import { buildWhatsAppHref } from '../../../../core/utils/whatsapp.util';
import { AuthService } from '../../../../core/services/auth.service';
import { Permission } from '../../../../core/models/auth/permission.enum';
import { MONTHS } from '../../../../core/config/months';
import {
  DisplayFinancialStatus,
  displayFinancialStatus,
  displayFinancialStatusLabel,
  financialStatusVariant,
  PRIX_NON_DEFINI,
} from '../../../../core/utils/financial-status.util';
import { FinancialStatus } from '../../../../core/models/dossier/dossier.model';
import { NouveauFraisFormComponent } from '../nouveau-frais/nouveau-frais-form.component';
import { SearchableSelectOption } from '../../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { ImportExportService } from '../../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../../core/utils/download-blob.util';

/** Shared by "Restant dû"/"Dont en retard" — the only value neither maps to a single FinancialStatus
 * nor (before this const existed) to any STATUS_FILTERS option, which is exactly why opening the
 * panel used to show a blank Statut select for either KPI. */
const RESTE_DU_STATUS = `${FinancialStatus.PartiellementPaye},${FinancialStatus.Impaye}` as DisplayFinancialStatus;

const STATUS_FILTERS: { value: DisplayFinancialStatus | ''; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: FinancialStatus.Paye, label: 'Payé' },
  { value: FinancialStatus.PartiellementPaye, label: 'Partiel' },
  { value: FinancialStatus.Impaye, label: 'Impayé' },
  { value: RESTE_DU_STATUS, label: 'Restant dû (Partiel + Impayé)' },
  { value: PRIX_NON_DEFINI, label: 'Prix à définir' },
];

@Component({
  selector: 'app-frais-dossier-list',
  imports: [
    DatePipe,
    DecimalPipe,
    DsCardComponent,
    DsBadgeComponent,
    DsPaginationComponent,
    DsDropdownMenuComponent,
    ModalShellComponent,
    NouveauFraisFormComponent,
    EmptyStateComponent,
  ],
  templateUrl: './frais-dossier-list.component.html',
  styleUrl: './frais-dossier-list.component.scss',
})
export class FraisDossierListComponent implements OnInit {
  private readonly dossierService = inject(DossierService);
  private readonly financeService = inject(FinanceService);
  private readonly importExportService = inject(ImportExportService);
  protected readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  protected readonly rows = signal<Dossier[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly summary = signal<FraisDossierSummary | null>(null);
  protected readonly loading = signal(true);

  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly filtersOpen = signal(false);
  /** Seeded from the ?financial_status= query param (Balance âgée widget click-through) — the
   * comma-joined value is sent straight through to the backend, which already accepts it as-is. */
  protected readonly statusFilter = signal<DisplayFinancialStatus | ''>(
    (this.route.snapshot.queryParamMap.get('financial_status') as DisplayFinancialStatus | null) ?? ''
  );
  protected readonly monthFilter = signal<number | ''>('');
  protected readonly yearFilter = signal<number | ''>('');
  /** Deliberately excludes the Balance âgée deep-link (date_from/date_to below) — that's not a
   * panel selection, it never shows in the panel and clearing the panel must never touch it. */
  protected readonly activeFilterCount = computed(
    () => (this.statusFilter() ? 1 : 0) + (this.monthFilter() ? 1 : 0) + (this.yearFilter() ? 1 : 0)
  );

  protected readonly page = signal(1);
  /** Balance âgée widget click-through — a precise, non-month-aligned day range. Independent of
   * the Mois/Année filters above (which the panel never reflects for this case), and unaffected
   * by clearFilters(). Signals (not plain fields) so activeKpiFilter/activeFilterBanner below can
   * react to them. */
  private readonly dateFrom = signal<string | undefined>(this.route.snapshot.queryParamMap.get('date_from') ?? undefined);
  private readonly dateTo = signal<string | undefined>(this.route.snapshot.queryParamMap.get('date_to') ?? undefined);

  /** Which KPI tile (if any) matches the current filter state exactly — derived, never a manually
   * synced flag, so it stays correct regardless of how that state was reached (KPI click, Balance
   * âgée deep-link, browser back/forward, a manual panel selection). */
  protected readonly activeKpiFilter = computed<'facture' | 'encaisse' | 'resteDu' | 'enRetard' | null>(() => {
    if (this.monthFilter() || this.yearFilter()) return null;
    const status = this.statusFilter();
    const from = this.dateFrom();
    const to = this.dateTo();
    if (status === '' && !from && !to) return 'facture';
    if (status === FinancialStatus.Paye && !from && !to) return 'encaisse';
    if (status === RESTE_DU_STATUS && !from && !to) return 'resteDu';
    if (status === RESTE_DU_STATUS && !from && to === this.daysAgo(30)) return 'enRetard';
    return null;
  });

  /** Plain-language summary of whatever the Statut select alone can't show — the compound
   * "Restant dû" status and/or an invisible date bound (Dont en retard's fixed 30j cutoff, or a
   * Balance âgée deep-link's arbitrary bracket). Null whenever the active status is a single
   * value already shown correctly by the panel (Payé/Impayé/Partiel/Prix à définir, no date bound). */
  protected readonly activeFilterBanner = computed<{ statusLabel: string; dateFrom: string | null; dateTo: string | null } | null>(() => {
    const status = this.statusFilter();
    const from = this.dateFrom();
    const to = this.dateTo();
    if (status !== RESTE_DU_STATUS && !from && !to) return null;
    const statusLabel =
      status === RESTE_DU_STATUS
        ? 'impayé ou partiellement payé'
        : status
          ? displayFinancialStatusLabel(status).toLowerCase()
          : 'tous statuts';
    return { statusLabel, dateFrom: from ?? null, dateTo: to ?? null };
  });

  protected readonly statusFilters = STATUS_FILTERS;
  protected readonly months = MONTHS;
  protected readonly years = computed<number[]>(() => {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current + 1; y >= current - 10; y--) {
      years.push(y);
    }
    return years;
  });
  protected readonly formatFcfa = formatFcfa;
  protected readonly displayFinancialStatus = displayFinancialStatus;
  protected readonly displayFinancialStatusLabel = displayFinancialStatusLabel;
  protected readonly financialStatusVariant = financialStatusVariant;

  protected readonly nouveauFraisOpen = signal(false);
  protected readonly exporting = signal(false);
  /** Dossier pre-selected when "Enregistrer un paiement" is opened from a row's recouvrement menu
   * instead of the header button — reset to null on every close so the header button always
   * reopens on an empty search. */
  protected readonly paiementDossierId = signal<number | null>(null);
  /** Built directly from the clicked row (which already has client.displayName) rather than
   * derived inside the form from its own DossierService.get() fetch, which doesn't eager-load
   * client — see NouveauFraisFormComponent's initialOption doc comment. */
  protected readonly paiementInitialOption = signal<SearchableSelectOption | null>(null);

  /** Pied de tableau — total sur la page affichée (pas sur l'ensemble filtré, cohérent avec le
   * mockup qui affiche un total correspondant aux lignes visibles). */
  protected readonly totals = computed(() => {
    const rows = this.rows();
    return {
      prix: rows.reduce((sum, d) => sum + (d.prix ?? 0), 0),
      totalPaye: rows.reduce((sum, d) => sum + d.totalPaye, 0),
      resteDue: rows.reduce((sum, d) => sum + d.resteDue, 0),
      totalFrais: rows.reduce((sum, d) => sum + (d.totalFrais ?? 0), 0),
      marge: rows.reduce((sum, d) => sum + (d.marge ?? 0), 0),
    };
  });

  ngOnInit(): void {
    this.load();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.runSearch();
  }

  /** One request ~250 ms after the last keystroke, not one per keystroke. */
  private readonly runSearch = debouncedAction(() => {
    this.page.set(1);
    this.load();
  });

  protected onSortFieldChange(field: string): void {
    this.sortField.set(field || null);
    this.sortDirection.set('asc');
    this.page.set(1);
    this.load();
  }

  protected toggleSortDirection(): void {
    this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
    this.load();
  }

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((v) => !v);
  }

  protected onStatusFilterChange(value: string): void {
    this.statusFilter.set(value as DisplayFinancialStatus | '');
    this.page.set(1);
    this.load();
  }

  protected onMonthFilterChange(value: string): void {
    this.monthFilter.set(value ? Number(value) : '');
    this.page.set(1);
    this.load();
  }

  protected onYearFilterChange(value: string): void {
    this.yearFilter.set(value ? Number(value) : '');
    this.page.set(1);
    this.load();
  }

  protected clearFilters(): void {
    this.statusFilter.set('');
    this.monthFilter.set('');
    this.yearFilter.set('');
    this.page.set(1);
    this.load();
  }

  /**
   * KPI tiles filter the list in place, same idea as the Dashboard "Balance âgée" widget's
   * click-through (dashboard.component.ts:openBalanceAgeeTranche) — reset any existing panel
   * filter first so the result always matches exactly what the clicked tile counted.
   */
  protected filterByFacture(): void {
    this.resetPanelFilters();
    this.page.set(1);
    this.load();
  }

  protected filterByEncaisse(): void {
    this.resetPanelFilters();
    this.statusFilter.set(FinancialStatus.Paye);
    this.page.set(1);
    this.load();
  }

  protected filterByResteDu(): void {
    this.resetPanelFilters();
    this.statusFilter.set(RESTE_DU_STATUS);
    this.page.set(1);
    this.load();
  }

  /** Matches FinanceController::summary()'s "dontEnRetard" exactly: any dossier still owed
   * (partiel OU impayé, pas seulement impayé) créé il y a plus de 30 jours. */
  protected filterByEnRetard(): void {
    this.resetPanelFilters();
    this.statusFilter.set(RESTE_DU_STATUS);
    this.dateTo.set(this.daysAgo(30));
    this.page.set(1);
    this.load();
  }

  /** Clears the compound status + date bound the banner is describing — deliberately broader than
   * clearFilters() (the panel's own "Réinitialiser les filtres", still scoped to statut/mois/année). */
  protected clearActiveFilterBanner(): void {
    this.statusFilter.set('');
    this.dateFrom.set(undefined);
    this.dateTo.set(undefined);
    this.page.set(1);
    this.load();
  }

  private resetPanelFilters(): void {
    this.statusFilter.set('');
    this.monthFilter.set('');
    this.yearFilter.set('');
    this.dateFrom.set(undefined);
    this.dateTo.set(undefined);
  }

  private daysAgo(n: number): string {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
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

  protected onPageChange(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected openNouveauFrais(): void {
    this.paiementDossierId.set(null);
    this.paiementInitialOption.set(null);
    this.nouveauFraisOpen.set(true);
  }

  protected openNouveauFraisFor(d: Dossier): void {
    this.paiementDossierId.set(d.id);
    this.paiementInitialOption.set({ id: d.id, label: `${d.reference} — ${d.client?.displayName ?? ''}` });
    this.nouveauFraisOpen.set(true);
  }

  protected closeNouveauFrais(): void {
    this.nouveauFraisOpen.set(false);
    this.paiementDossierId.set(null);
    this.paiementInitialOption.set(null);
  }

  protected onPaiementRecorded(): void {
    this.closeNouveauFrais();
    this.load();
  }

  /** Jours écoulés depuis la création du dossier — équivalent client-side de "joursDeRetard" côté
   * widget Dashboard "Relances à faire" (DashboardController::relancesAFaire()), affiché seulement
   * sur les lignes avec un reste dû. */
  protected joursDeRetard(d: Dossier): number {
    return Math.floor((Date.now() - new Date(d.dateCreation).getTime()) / 86_400_000);
  }

  protected whatsappHrefFor(d: Dossier): string | null {
    return buildWhatsAppHref(d.client?.telephone, `Bonjour, je vous contacte au sujet de votre dossier ${d.reference}.`);
  }

  protected onExportExcel(): void {
    this.exporting.set(true);
    this.importExportService
      .exportData('frais-dossier', this.buildFilter())
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe((blob) => {
        downloadBlob(blob, 'frais-dossier_export.xlsx');
      });
  }

  protected onExportAll(): void {
    this.exporting.set(true);
    this.importExportService
      .exportData('frais-dossier', {}, true)
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe((blob) => {
        downloadBlob(blob, 'frais-dossier_export.xlsx');
      });
  }

  protected buildFilter(): DossierFilter {
    const filter: DossierFilter = {
      page: this.page(),
      per_page: 20,
      sort: this.sortField() ?? 'created_at',
      direction: this.sortField() ? this.sortDirection() : 'desc',
    };
    if (this.search()) filter.search = this.search();
    if (this.dateFrom()) filter.date_from = this.dateFrom();
    if (this.dateTo()) filter.date_to = this.dateTo();
    if (this.statusFilter()) filter.financial_status = this.statusFilter();
    if (this.monthFilter()) filter.month = this.monthFilter() as number;
    if (this.yearFilter()) filter.year = this.yearFilter() as number;
    return filter;
  }

  private loadSub?: Subscription;

  private load(): void {
    this.loading.set(true);
    const filter = this.buildFilter();

    this.loadSub?.unsubscribe();

    this.loadSub = this.dossierService.list(filter).subscribe({
      next: (res) => {
        this.rows.set(res.data);
        this.meta.set(res.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    // KPI tiles deliberately ignore financial_status (they describe the whole filtered
    // population, not a tautological subset of themselves) — the backend already ignores it too.
    this.financeService.summary(filter).subscribe((res) => this.summary.set(res));
  }
}
