import { Component, OnChanges, computed, inject, input, output, signal } from '@angular/core';
import { DataTableComponent, TableColumn } from '../../../shared';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { REPORT_COLUMNS_BY_ENTITY, ReportEntity, ReportTableRow } from '../../../core/models/reporting/reporting.model';
import { ReportTableService } from '../data/report-table.service';
import { NotificationService } from '../../../core/services/notification.service';

export interface ReportTableConfig {
  entity: ReportEntity;
  columns: string[];
  filters: Record<string, unknown>;
}

/** Bloc-2 tabular report — column picker + <app-data-table>, same filters as the active chart/report context. */
@Component({
  selector: 'app-report-table',
  imports: [DsCardComponent, DsBadgeComponent, DataTableComponent],
  templateUrl: './report-table.component.html',
  styleUrl: './report-table.component.scss',
})
export class ReportTableComponent implements OnChanges {
  private readonly tableService = inject(ReportTableService);
  private readonly notifications = inject(NotificationService);

  readonly entity = input.required<ReportEntity>();
  readonly filters = input<Record<string, unknown>>({});
  readonly initialColumns = input<string[] | null>(null);

  readonly configChange = output<ReportTableConfig>();

  protected readonly availableColumns = computed(() => REPORT_COLUMNS_BY_ENTITY[this.entity()] ?? []);
  protected readonly selectedColumns = signal<string[]>([]);
  protected readonly rows = signal<ReportTableRow[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly pickerOpen = signal(false);

  protected readonly columns = computed<TableColumn<ReportTableRow>[]>(() =>
    this.selectedColumns().map((key) => ({
      key,
      label: this.availableColumns().find((c) => c.key === key)?.label ?? key,
      value: (row: ReportTableRow) => this.formatCell(row[key]),
    }))
  );

  private page = 1;

  ngOnChanges(): void {
    const defaults = this.initialColumns() ?? this.availableColumns().slice(0, 4).map((c) => c.key);
    if (this.selectedColumns().length === 0) {
      this.selectedColumns.set(defaults);
    }
    this.page = 1;
    this.load();
  }

  protected togglePicker(): void {
    this.pickerOpen.set(!this.pickerOpen());
  }

  protected isSelected(key: string): boolean {
    return this.selectedColumns().includes(key);
  }

  protected toggleColumn(key: string): void {
    const current = this.selectedColumns();
    const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    if (next.length === 0) {
      return;
    }
    this.selectedColumns.set(next);
    this.page = 1;
    this.load();
  }

  protected onPageChange(page: number): void {
    this.page = page;
    this.load();
  }

  private load(): void {
    const columns = this.selectedColumns();
    if (columns.length === 0) {
      return;
    }
    this.loading.set(true);
    this.tableService.fetch(this.entity(), columns, this.filters(), this.page).subscribe({
      next: (result) => {
        this.rows.set(result.data);
        this.meta.set(result.meta);
        this.loading.set(false);
        this.configChange.emit({ entity: this.entity(), columns, filters: this.filters() });
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Impossible de charger le tableau du rapport.');
      },
    });
  }

  private formatCell(value: unknown): string {
    if (value === null || value === undefined) {
      return '—';
    }
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return new Date(value).toLocaleDateString('fr-FR');
    }
    return String(value);
  }
}
