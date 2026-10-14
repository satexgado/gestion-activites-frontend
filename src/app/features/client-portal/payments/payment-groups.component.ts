import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { catchError, of } from 'rxjs';
import { formatFcfa } from '../../../core/utils/currency.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { fetchAllPages } from '../../../core/utils/fetch-all-pages.util';
import { createPagedFeed } from '../../../core/utils/paged-feed.util';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { InfiniteScrollSentinelComponent } from '../../../shared/ui/infinite-scroll-sentinel/infinite-scroll-sentinel.component';
import { PaymentGroupBy, PaymentQuery, PortalGroupPage, PortalGroupTotals, PortalOperation, PortalPaymentGroup, PortalPaymentService } from '../data/portal-payment.service';
import { GROUP_VIEWS, operationTitle, shortDate } from '../portal-payments.util';

interface GroupDetail {
  items: PortalOperation[];
  loading: boolean;
  failed: boolean;
}

/**
 * The statement grouped by vehicle, titulaire or dossier: a table with one row per group (billed, paid, still owed,
 * number of dossiers) and a total row. A row opens to the operations of that group — fees and payments, oldest first,
 * each payment with its receipt. Groups load page by page; the operations of a group load when it is opened.
 * Read-only; the selection (search, filters, order of the groups) comes from the page.
 */
@Component({
  selector: 'app-payment-groups',
  imports: [EmptyStateComponent, InfiniteScrollSentinelComponent],
  templateUrl: './payment-groups.component.html',
  styleUrl: './payment-groups.component.scss',
})
export class PaymentGroupsComponent {
  private readonly service = inject(PortalPaymentService);

  readonly by = input.required<PaymentGroupBy>();
  /** Search + filters + order of the groups. */
  readonly query = input.required<PaymentQuery>();
  /** Whether a search or a filter narrows the statement (changes the empty message). */
  readonly narrowed = input(false);
  readonly cleared = output<void>();

  protected readonly groups = createPagedFeed<PortalPaymentGroup, PortalGroupPage>((page) => this.service.groups(this.by(), this.query(), page));
  protected readonly totals = signal<PortalGroupTotals | null>(null);
  protected readonly expanded = signal<ReadonlySet<number>>(new Set());
  protected readonly details = signal<ReadonlyMap<number, GroupDetail>>(new Map());
  protected readonly receiptBusy = signal<number | null>(null);

  protected readonly view = computed(() => GROUP_VIEWS.find((v) => v.value === this.by()) ?? GROUP_VIEWS[0]);
  /** Same amount format as elsewhere, with a regular no-break space. */
  protected readonly fcfa = (value: number): string => formatFcfa(value).replace(/ /g, ' ');
  protected readonly operationTitle = operationTitle;
  protected readonly shortDate = shortDate;

  /** Bumped on every reset so the operations of a closed / replaced selection never land in the new table. */
  private generation = 0;

  constructor() {
    effect(() => {
      this.by();
      this.query();
      untracked(() => {
        this.generation++;
        this.expanded.set(new Set());
        this.details.set(new Map());
        this.groups.reset();
      });
    });
    // The total row comes with the first page of groups (every group of the selection, not only the loaded ones).
    effect(() => {
      const first = this.groups.first();
      this.totals.set(first?.totals ?? null);
    });
  }

  protected isOpen(id: number): boolean {
    return this.expanded().has(id);
  }

  protected detail(id: number): GroupDetail | undefined {
    return this.details().get(id);
  }

  protected toggle(group: PortalPaymentGroup): void {
    const open = new Set(this.expanded());
    if (open.has(group.id)) {
      open.delete(group.id);
      this.expanded.set(open);
      return;
    }
    open.add(group.id);
    this.expanded.set(open);
    if (!this.details().has(group.id)) {
      this.loadDetail(group.id);
    }
  }

  protected retryDetail(id: number): void {
    this.loadDetail(id);
  }

  protected downloadReceipt(operation: PortalOperation): void {
    if (operation.paiementId === null || this.receiptBusy() !== null) {
      return;
    }
    this.receiptBusy.set(operation.paiementId);
    this.service.receipt(operation.paiementId).subscribe({
      next: (blob) => {
        downloadBlob(blob, `recu-${operation.dossierReference}-${operation.paiementId}.pdf`);
        this.receiptBusy.set(null);
      },
      error: () => this.receiptBusy.set(null),
    });
  }

  /** The operations of one group within the current selection, oldest first (fees before payments of the same day). */
  private loadDetail(id: number): void {
    const mine = this.generation;
    this.setDetail(id, { items: [], loading: true, failed: false });

    const own: PaymentQuery = { ...this.query(), orderBy: null, direction: null, sort: 'ancien' };
    const scoped: PaymentQuery =
      this.by() === 'vehicule' ? { ...own, vehicleId: id } : this.by() === 'titulaire' ? { ...own, titulaireId: id } : { ...own, dossierId: id };

    fetchAllPages((page) => this.service.operations(scoped, page, 100))
      .pipe(catchError(() => of(null)))
      .subscribe((items) => {
        if (mine !== this.generation) {
          return;
        }
        this.setDetail(id, items === null ? { items: [], loading: false, failed: true } : { items, loading: false, failed: false });
      });
  }

  private setDetail(id: number, detail: GroupDetail): void {
    const next = new Map(this.details());
    next.set(id, detail);
    this.details.set(next);
  }
}
