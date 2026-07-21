import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { VehicleService } from '../data/vehicle.service';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { VehicleFilter } from '../../../core/models/vehicle/vehicle-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsOfflineBannerComponent } from '../../../design-system/ui/ds-offline-banner/ds-offline-banner.component';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { OfflineReadCacheService } from '../../../core/services/offline-read-cache.service';
import { isNetworkFailure } from '../../../core/utils/http-network-failure.util';

/** Vehicle row with its owner's name resolved up front — never looked up imperatively at render time (see load()). */
interface VehicleRow extends Vehicle {
  ownerName: string;
}

interface VehicleListSnapshot {
  rows: VehicleRow[];
  meta: PaginationMeta | null;
}

const OFFLINE_CACHE_KEY = 'vehicles-list';

@Component({
  selector: 'app-vehicle-list',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsAvatarComponent, DsPaginationComponent, DsOfflineBannerComponent],
  templateUrl: './vehicle-list.component.html',
  styleUrl: './vehicle-list.component.scss',
})
export class VehicleListComponent implements OnInit {
  private readonly vehicleService = inject(VehicleService);
  private readonly importExportService = inject(ImportExportService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly offlineCache = inject(OfflineReadCacheService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  /** Bloc 3 PWA — true once a load falls back to the last known snapshot after a network failure. */
  protected readonly offlineMode = signal(false);
  protected readonly offlineSyncedAt = signal<Date | null>(null);

  protected readonly rows = signal<VehicleRow[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  /** Fixed-length placeholder array for skeleton cards while loading(). */
  protected readonly skeletonRows = Array.from({ length: 6 }, (_, i) => i);

  private filter: VehicleFilter = { page: 1, per_page: 12 };

  ngOnInit(): void {
    this.load();
  }

  protected readonly typeIcon = vehicleTypeIcon;
  protected readonly typeLabel = vehicleTypeLabel;

  protected year(dateMiseEnCirculation?: string): string | null {
    return dateMiseEnCirculation ? new Date(dateMiseEnCirculation).getFullYear().toString() : null;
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

  protected onExportExcel(): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.importExportService.exportData('vehicles', this.filter).subscribe((blob) => {
      downloadBlob(blob, 'vehicles_export.xlsx');
    });
  }

  protected onExportAll(): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.importExportService.exportData('vehicles', {}, true).subscribe((blob) => {
      downloadBlob(blob, 'vehicles_export.xlsx');
    });
  }

  /** Bloc 3 PWA — explicit message rather than a silent failure once a write action is attempted while serving the offline snapshot. */
  private blockIfOffline(): boolean {
    if (this.offlineMode()) {
      this.notifications.error('Action indisponible hors-ligne — reconnectez-vous pour effectuer cette action.');
    }
    return this.offlineMode();
  }

  protected deleteVehicle(vehicle: Vehicle): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.confirmDialog
      .confirm({
        title: 'Supprimer le véhicule',
        message: `Supprimer le véhicule "${vehicle.marque} ${vehicle.modele}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.vehicleService.delete(vehicle.id).subscribe(() => {
          this.notifications.success('Véhicule supprimé.');
          this.load();
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    // Owner name comes straight from the eager-loaded `client` field (see
    // VehicleController@index) — no separate bulk client-list fetch needed.
    this.vehicleService.list(this.filter).subscribe({
      next: (vehicles) => {
        const rows = vehicles.data.map((v) => ({ ...v, ownerName: v.client?.displayName ?? `Client #${v.clientId}` }));
        this.rows.set(rows);
        this.meta.set(vehicles.meta);
        this.loading.set(false);
        this.offlineMode.set(false);
        this.offlineCache.save<VehicleListSnapshot>(OFFLINE_CACHE_KEY, { rows, meta: vehicles.meta });
      },
      error: (err) => {
        this.loading.set(false);
        if (!isNetworkFailure(err)) {
          return;
        }
        const snapshot = this.offlineCache.get<VehicleListSnapshot>(OFFLINE_CACHE_KEY);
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
