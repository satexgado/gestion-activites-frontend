import { Component, ElementRef, HostListener, ViewChild, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { debouncedAction } from '../../../core/utils/debounced-action.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { PaymentGroupsComponent } from './payment-groups.component';
import { GroupSortField, PaymentGroupBy, PaymentOptions, PaymentQuery, PaymentType, PortalPaymentService, PortalPaymentTotals } from '../data/portal-payment.service';
import { GROUP_VIEWS, MONTH_NAMES, activeFilterCount, groupSortFields, hasSelection } from '../portal-payments.util';

/**
 * "Paiements" — the client's statement of account, read by vehicle, by titulaire or by dossier: three totals on top,
 * then a table with one row per group that opens to its fees and payments (each payment with its receipt).
 * Searchable word by word, filterable (type, year, month, dates, amount, vehicle, démarche, dossiers still owing) and
 * sortable; the totals, the table and the PDF export all follow the selection. Read-only.
 */
@Component({
  selector: 'app-portal-payments',
  imports: [RouterLink, PaymentGroupsComponent],
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss',
})
export class PortalPaymentsComponent {
  private readonly service = inject(PortalPaymentService);

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  protected readonly views = GROUP_VIEWS;
  protected readonly months = MONTH_NAMES.map((label, index) => ({ value: index + 1, label }));

  /** How the statement is read: one row per vehicle, per titulaire or per dossier. */
  protected readonly by = signal<PaymentGroupBy>('vehicule');

  // ---- The selection (search, filters, order of the groups) ----
  protected readonly search = signal('');
  protected readonly type = signal<PaymentType | null>(null);
  protected readonly vehicleId = signal<number | null>(null);
  protected readonly templateId = signal<number | null>(null);
  protected readonly year = signal<number | null>(null);
  protected readonly month = signal<number | null>(null);
  protected readonly from = signal<string | null>(null);
  protected readonly to = signal<string | null>(null);
  protected readonly min = signal<number | null>(null);
  protected readonly max = signal<number | null>(null);
  protected readonly withBalance = signal(false);
  /** The `"Trier par…`" menu: no field = latest operation first; picking a field starts ascending, the arrow flips it. */
  protected readonly sortField = signal<GroupSortField | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly filtersOpen = signal(false);
  protected readonly options = signal<PaymentOptions>({ years: [], vehicles: [], demarches: [] });

  /** Search + filters: what the totals, the table and the PDF depend on. */
  private readonly selection = computed<PaymentQuery>(
    () => ({
      search: this.search(),
      type: this.type(),
      vehicleId: this.vehicleId(),
      processTemplateId: this.templateId(),
      year: this.year(),
      month: this.month(),
      from: this.from(),
      to: this.to(),
      min: this.min(),
      max: this.max(),
      withBalance: this.withBalance(),
    }),
    // The order of the groups must not reload the totals: same content, same selection.
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  /** The selection plus the order of the groups. */
  protected readonly groupQuery = computed<PaymentQuery>(() => ({ ...this.selection(), orderBy: this.sortField(), direction: this.sortDirection() }));

  protected readonly sortFields = computed(() => groupSortFields(this.by()));
  protected readonly activeFilters = computed(() => activeFilterCount(this.selection()));
  protected readonly narrowed = computed(() => hasSelection(this.selection()));

  protected readonly totals = signal<PortalPaymentTotals | null>(null);
  protected readonly totalsFailed = signal(false);
  protected readonly exporting = signal(false);

  /** Same amount format as elsewhere, with a regular no-break space (the default narrow one sticks the digits together in this font). */
  protected readonly fcfa = (value: number): string => formatFcfa(value).replace(/ /g, ' ');

  private searchDraft = '';
  private readonly commitSearch = debouncedAction(() => this.search.set(this.searchDraft.trim()));
  private totalsRequest = 0;

  constructor() {
    // A new search or filter reloads the three totals at the top (the table reloads itself).
    effect(() => {
      this.selection();
      untracked(() => this.loadTotals());
    });

    this.service
      .options()
      .pipe(catchError(() => of<PaymentOptions>({ years: [], vehicles: [], demarches: [] })))
      .subscribe((options) => this.options.set(options));
  }

  // ---- Handlers ----
  protected onSearch(value: string): void {
    this.searchDraft = value;
    this.commitSearch();
  }

  protected onType(value: string): void {
    this.type.set(value === 'versement' || value === 'frais' ? value : null);
  }

  protected onVehicle(value: string): void {
    this.vehicleId.set(value ? Number(value) : null);
  }

  protected onTemplate(value: string): void {
    this.templateId.set(value ? Number(value) : null);
  }

  protected onYear(value: string): void {
    this.year.set(value ? Number(value) : null);
  }

  protected onMonth(value: string): void {
    this.month.set(value ? Number(value) : null);
  }

  /** Dates stay consistent: moving "Du" past "Au" (or the reverse) clears the other bound instead of asking for something impossible. */
  protected onFrom(value: string): void {
    this.from.set(value || null);
    if (value && this.to() && this.to()! < value) this.to.set(null);
  }

  protected onTo(value: string): void {
    this.to.set(value || null);
    if (value && this.from() && this.from()! > value) this.from.set(null);
  }

  protected onMin(value: string): void {
    const n = value === '' ? null : Math.max(0, Number(value));
    this.min.set(n !== null && Number.isFinite(n) ? n : null);
    if (this.min() !== null && this.max() !== null && this.max()! < this.min()!) this.max.set(null);
  }

  protected onMax(value: string): void {
    const n = value === '' ? null : Math.max(0, Number(value));
    this.max.set(n !== null && Number.isFinite(n) ? n : null);
    if (this.max() !== null && this.min() !== null && this.min()! > this.max()!) this.min.set(null);
  }

  protected onSortField(value: string): void {
    const field = this.sortFields().find((f) => f.value === value)?.value ?? null;
    this.sortField.set(field);
    this.sortDirection.set('asc');
  }

  protected toggleSortDirection(): void {
    this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
  }

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((open) => !open);
  }

  protected clearFilters(): void {
    this.type.set(null);
    this.vehicleId.set(null);
    this.templateId.set(null);
    this.year.set(null);
    this.month.set(null);
    this.from.set(null);
    this.to.set(null);
    this.min.set(null);
    this.max.set(null);
    this.withBalance.set(false);
  }

  /** Clears the search box as well as every filter (the empty state's button). */
  protected clearAll(searchInput: HTMLInputElement): void {
    searchInput.value = '';
    this.searchDraft = '';
    this.search.set('');
    this.clearFilters();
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

  /** The PDF lists the operations of the selection, oldest to newest within the usual statement order. */
  protected exportPdf(): void {
    if (this.exporting()) {
      return;
    }
    this.exporting.set(true);
    this.service.exportPdf({ ...this.selection(), sort: 'recent' }).subscribe({
      next: (blob) => {
        downloadBlob(blob, `releve-paiements_${new Date().toISOString().slice(0, 10)}.pdf`);
        this.exporting.set(false);
      },
      error: () => this.exporting.set(false),
    });
  }

  private loadTotals(): void {
    const mine = ++this.totalsRequest;
    this.totals.set(null);
    this.totalsFailed.set(false);
    this.service.totals(this.selection()).subscribe({
      next: ({ totals }) => {
        if (mine === this.totalsRequest) {
          this.totals.set(totals);
        }
      },
      error: () => {
        if (mine === this.totalsRequest) {
          this.totalsFailed.set(true);
        }
      },
    });
  }
}
