import { Component, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { debouncedAction } from '../../../../core/utils/debounced-action.util';
import { Subscription } from 'rxjs';
import { DecimalPipe, UpperCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize, map, tap } from 'rxjs';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';
import { DsAvatarComponent } from '../../../../design-system/ui/ds-avatar/ds-avatar.component';
import { DsPaginationComponent } from '../../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsDropdownMenuComponent } from '../../../../design-system/ui/ds-dropdown-menu/ds-dropdown-menu.component';
import { ModalShellComponent } from '../../../../shared/ui/modal-shell/modal-shell.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import {
  DsSearchableSelectComponent,
  SearchableSelectOption,
  SearchableSelectSuggestions,
} from '../../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { ConfirmDialogService } from '../../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Permission } from '../../../../core/models/auth/permission.enum';
import { MONTHS } from '../../../../core/config/months';
import { DepenseListService, DepensesByAgentRow, DepensesFilter, DepensesSummary } from '../data/depense-list.service';
import { DepenseService } from '../../../dossiers/data/depense.service';
import { DossierService } from '../../../dossiers/data/dossier.service';
import { Depense, DepenseSuggestionOption } from '../../../../core/models/depense/depense.model';
import { PaginationMeta } from '../../../../core/models/common/pagination.model';
import { formatFcfa } from '../../../../core/utils/currency.util';
import { ImportExportService } from '../../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../../core/utils/download-blob.util';

interface DepenseDayGroup {
  label: string;
  total: number;
  items: Depense[];
}

@Component({
  selector: 'app-depense-list',
  imports: [
    ReactiveFormsModule,
    DecimalPipe,
    UpperCasePipe,
    DsCardComponent,
    DsAvatarComponent,
    DsPaginationComponent,
    DsDropdownMenuComponent,
    ModalShellComponent,
    DsSearchableSelectComponent,
    EmptyStateComponent,
  ],
  templateUrl: './depense-list.component.html',
  styleUrl: './depense-list.component.scss',
})
export class DepenseListComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly depenseListService = inject(DepenseListService);
  private readonly depenseService = inject(DepenseService);
  private readonly dossierService = inject(DossierService);
  private readonly importExportService = inject(ImportExportService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  protected readonly formatFcfa = formatFcfa;

  protected readonly rows = signal<Depense[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly summary = signal<DepensesSummary | null>(null);
  /** Filtered by every active filter (including agent itself) — feeds the sidebar block only. */
  protected readonly byAgent = signal<DepensesByAgentRow[]>([]);
  /** Fetched once, unfiltered — feeds the Agent filter dropdown's option list, which must never
   * collapse to just the currently-selected agent. */
  protected readonly agentOptions = signal<DepensesByAgentRow[]>([]);
  /** Same reasoning as agentOptions, for the Poste de dépense filter. */
  protected readonly libelleOptions = signal<string[]>([]);
  protected readonly loading = signal(true);
  /** Placeholder rows for the loading skeleton — same pattern as dossier-list's skeletonRows. */
  protected readonly skeletonRows = Array.from({ length: 3 }, (_, i) => i);

  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly filtersOpen = signal(false);
  protected readonly agentFilter = signal<number | ''>('');
  protected readonly libelleFilter = signal<string | ''>('');
  protected readonly monthFilter = signal<number | ''>('');
  protected readonly yearFilter = signal<number | ''>('');
  protected readonly activeFilterCount = computed(
    () =>
      (this.agentFilter() ? 1 : 0) +
      (this.libelleFilter() ? 1 : 0) +
      (this.monthFilter() ? 1 : 0) +
      (this.yearFilter() ? 1 : 0)
  );

  protected readonly months = MONTHS;
  protected readonly years = computed<number[]>(() => {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current + 1; y >= current - 10; y--) {
      years.push(y);
    }
    return years;
  });

  protected readonly page = signal(1);

  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly exporting = signal(false);

  protected readonly form = this.fb.group({
    dossierId: this.fb.control<number | null>(null, Validators.required),
    libelle: this.fb.control('', Validators.required),
    montant: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    dateDepense: this.fb.control(new Date().toISOString().slice(0, 10), Validators.required),
  });

  private lastSuggestions: DepenseSuggestionOption[] = [];

  constructor() {
    this.form.controls.libelle.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.onLibelleChanged());
  }

  protected readonly dossierSearch = (query: string): Observable<SearchableSelectOption[]> =>
    this.dossierService
      .list({ search: query, per_page: 20 })
      .pipe(map((res) => res.data.map((d) => ({ id: d.id, label: `${d.reference} — ${d.client?.displayName ?? ''}` }))));

  protected readonly depenseSuggestions = (): Observable<SearchableSelectSuggestions> =>
    this.depenseService.suggestions().pipe(
      tap((result) => {
        this.lastSuggestions = [...result.recents, ...result.frequents, ...result.teamRecents];
      }),
      map((result) => ({
        recents: result.recents.map((o) => ({ id: o.id, label: o.label })),
        frequents: result.frequents.map((o) => ({ id: o.id, label: o.label })),
        teamRecents: result.teamRecents.map((o) => ({ id: o.id, label: o.label })),
      }))
    );

  /** "Aujourd'hui"/"Hier"/date groupings computed client-side over the already date-sorted flat
   * list — relative to "now" at render time, and keeps the backend response reusable for export
   * without baking a specific grouping shape into it. */
  protected readonly groupedByDay = computed<DepenseDayGroup[]>(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const yesterdayKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const groups = new Map<string, Depense[]>();

    for (const depense of this.rows()) {
      const key = depense.dateDepense;
      const bucket = groups.get(key);
      if (bucket) bucket.push(depense);
      else groups.set(key, [depense]);
    }

    return [...groups.entries()]
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([key, items]) => ({
        label: this.labelForDay(key, todayKey, yesterdayKey),
        total: items.reduce((sum, d) => sum + d.montant, 0),
        items,
      }));
  });

  ngOnInit(): void {
    this.load();
    // byAgent() ranks by amount (the sidebar block); the dropdown reads better alphabetically.
    this.depenseListService
      .byAgent()
      .subscribe((res) => this.agentOptions.set([...res.data].sort((a, b) => a.agentName.localeCompare(b.agentName, 'fr', { sensitivity: 'base' }))));
    this.depenseListService.libelles().subscribe((res) => this.libelleOptions.set(res.data));
  }

  private labelForDay(key: string, todayKey: string, yesterdayKey: string): string {
    if (key === todayKey) return "Aujourd'hui — " + this.formatDayLabel(key);
    if (key === yesterdayKey) return 'Hier — ' + this.formatDayLabel(key);
    return this.formatDayLabel(key);
  }

  private formatDayLabel(isoDate: string): string {
    return new Date(isoDate + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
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

  protected onAgentFilterChange(value: string): void {
    this.agentFilter.set(value ? Number(value) : '');
    this.page.set(1);
    this.load();
  }

  protected onLibelleFilterChange(value: string): void {
    this.libelleFilter.set(value);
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
    this.agentFilter.set('');
    this.libelleFilter.set('');
    this.monthFilter.set('');
    this.yearFilter.set('');
    this.page.set(1);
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

  protected onPageChange(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected openForm(): void {
    this.form.reset({ dossierId: null, libelle: '', montant: null, dateDepense: new Date().toISOString().slice(0, 10) });
    this.formOpen.set(true);
  }

  protected onLibelleChanged(): void {
    const libelle = this.form.controls.libelle.value;
    const match = this.lastSuggestions.find((s) => s.label === libelle);
    if (match && !this.form.controls.montant.dirty) {
      this.form.controls.montant.setValue(match.montant);
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.depenseService.create(raw.dossierId!, { montant: raw.montant!, dateDepense: raw.dateDepense, libelle: raw.libelle }).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.notifications.success('Dépense enregistrée.');
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  /**
   * Confirm-then-refetch, deliberately NOT an optimistic client-side subtraction — this screen's
   * KPIs (coût moyen, poste principal, répartition) can't be trivially adjusted locally without
   * re-deriving the whole aggregation, so a stale cached total would be a real risk here. Always
   * re-pulls summary()/list()/byAgent() fresh from the server after a delete.
   */
  protected deleteDepense(depense: Depense): void {
    this.confirmDialog
      .confirm({ title: 'Supprimer la dépense', message: `Supprimer « ${depense.libelle} » (${formatFcfa(depense.montant)}) ?`, danger: true })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.depenseService.remove(depense.dossierId, depense.id).subscribe({
          next: () => {
            this.notifications.success('Dépense supprimée.');
            this.load();
          },
          error: () => this.notifications.error('Impossible de supprimer cette dépense.'),
        });
      });
  }

  protected onExportExcel(): void {
    this.exporting.set(true);
    this.importExportService
      .exportData('depenses', this.buildFilter())
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe((blob) => {
        downloadBlob(blob, 'depenses_export.xlsx');
      });
  }

  protected onExportAll(): void {
    this.exporting.set(true);
    this.importExportService
      .exportData('depenses', {}, true)
      .pipe(finalize(() => this.exporting.set(false)))
      .subscribe((blob) => {
        downloadBlob(blob, 'depenses_export.xlsx');
      });
  }

  protected buildFilter(): DepensesFilter {
    const filter: DepensesFilter = {
      page: this.page(),
      per_page: 50,
      sort: this.sortField() ?? undefined,
      direction: this.sortField() ? this.sortDirection() : undefined,
    };
    if (this.search()) filter.search = this.search();
    if (this.agentFilter()) filter.agent = this.agentFilter() as number;
    if (this.libelleFilter()) filter.libelle = this.libelleFilter();
    if (this.monthFilter()) filter.month = this.monthFilter() as number;
    if (this.yearFilter()) filter.year = this.yearFilter() as number;
    return filter;
  }

  private loadSub?: Subscription;

  private load(): void {
    this.loading.set(true);
    const filter = this.buildFilter();

    this.loadSub?.unsubscribe();

    this.loadSub = this.depenseListService.list(filter).subscribe({
      next: (res) => {
        this.rows.set(res.data);
        this.meta.set(res.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.depenseListService.summary(filter).subscribe((res) => this.summary.set(res));
    this.depenseListService.byAgent(filter).subscribe((res) => this.byAgent.set(res.data));
  }
}
