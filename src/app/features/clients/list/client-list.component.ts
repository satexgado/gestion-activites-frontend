import { Component, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { ClientService } from '../data/client.service';
import { Client, ClientType } from '../../../core/models/client/client.model';
import { ClientFilter } from '../../../core/models/client/client-filter.model';
import { clientDisplayName } from '../../../core/utils/client-display-name.util';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../core/utils/download-blob.util';

@Component({
  selector: 'app-client-list',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsAvatarComponent, DsPaginationComponent],
  templateUrl: './client-list.component.html',
  styleUrl: './client-list.component.scss',
})
export class ClientListComponent implements OnInit {
  private readonly clientService = inject(ClientService);
  private readonly importExportService = inject(ImportExportService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  protected readonly rows = signal<Client[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly filtersOpen = signal(false);
  protected readonly typeFilter = signal<ClientType | ''>('');
  protected readonly actifFilter = signal<'' | 'true' | 'false'>('');
  protected readonly activeFilterCount = computed(() => (this.typeFilter() ? 1 : 0) + (this.actifFilter() ? 1 : 0));

  /** Fixed-length placeholder array for skeleton rows/cards while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  private filter: ClientFilter = { page: 1, per_page: 10 };

  ngOnInit(): void {
    this.load();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  }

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

  protected onTypeFilterChange(value: string): void {
    this.typeFilter.set(value as ClientType | '');
    this.applyFilters();
  }

  protected onActifFilterChange(value: string): void {
    this.actifFilter.set(value as '' | 'true' | 'false');
    this.applyFilters();
  }

  protected clearFilters(): void {
    this.typeFilter.set('');
    this.actifFilter.set('');
    this.applyFilters();
  }

  private applyFilters(): void {
    this.filter = {
      ...this.filter,
      type: this.typeFilter() || undefined,
      actif: this.actifFilter() === '' ? undefined : this.actifFilter() === 'true',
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

  protected readonly displayName = clientDisplayName;

  /** Respects the current search/type/actif filter (Bloc 3 — "exporte ce qui est affiché/filtré"). */
  protected onExportExcel(): void {
    this.importExportService.exportData('clients', this.filter).subscribe((blob) => {
      downloadBlob(blob, 'clients_export.xlsx');
    });
  }

  protected onExportAll(): void {
    this.importExportService.exportData('clients', {}, true).subscribe((blob) => {
      downloadBlob(blob, 'clients_export.xlsx');
    });
  }

  protected deleteClient(client: Client): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer le client',
        message: `Supprimer le client "${this.displayName(client)}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.clientService.delete(client.id).subscribe(() => {
          this.notifications.success('Client supprimé.');
          this.load();
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.clientService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
