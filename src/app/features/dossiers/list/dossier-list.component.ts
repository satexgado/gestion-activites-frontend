import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { DossierService } from '../data/dossier.service';
import { Dossier, DossierFilter } from '../../../core/models/dossier/dossier.model';
import { DOSSIER_STATUS_LABELS, AppRouteData } from '../../../core/config/route-data.types';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsOfflineBannerComponent } from '../../../design-system/ui/ds-offline-banner/ds-offline-banner.component';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { OfflineReadCacheService } from '../../../core/services/offline-read-cache.service';
import { isNetworkFailure } from '../../../core/utils/http-network-failure.util';
import { OfflineDossier, redactDossierFinancials } from '../../../core/utils/dossier-offline-redact.util';

/** Dossier row with client/vehicle names resolved up front — never looked up imperatively at render time (see load(), and the NG0100 bug this avoids in vehicle-list). */
interface DossierRow extends Dossier {
  clientName: string;
  vehicleLabel: string;
  processTemplateLabel: string;
}

/** Bloc 3 PWA — money fields never enter the offline snapshot, even though this list's template never renders them either. */
interface DossierListSnapshot {
  rows: OfflineDossier<DossierRow>[];
  meta: PaginationMeta | null;
}

@Component({
  selector: 'app-dossier-list',
  imports: [RouterLink, DatePipe, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsPaginationComponent, DsOfflineBannerComponent],
  templateUrl: './dossier-list.component.html',
  styleUrl: './dossier-list.component.scss',
})
export class DossierListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly dossierService = inject(DossierService);
  private readonly importExportService = inject(ImportExportService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly offlineCache = inject(OfflineReadCacheService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  /** Bloc 3 PWA — true once a load falls back to the last known snapshot after a network failure. */
  protected readonly offlineMode = signal(false);
  protected readonly offlineSyncedAt = signal<Date | null>(null);
  /** Scoped to the route (Actifs vs Finalisés vs vehicle_id-filtered) so one screen's snapshot never leaks into another's. */
  private offlineCacheKey = 'dossiers-list';

  /** Bloc 3 PWA — always the redacted (money-free) shape; the list template never needed those fields. */
  protected readonly rows = signal<OfflineDossier<DossierRow>[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly title = signal('Dossiers');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly statusVariant = dossierStatusVariant;

  /** Fixed-length placeholder array for skeleton rows/cards while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  private filter: DossierFilter = { page: 1, per_page: 10 };

  ngOnInit(): void {
    const data = this.route.snapshot.data as AppRouteData;
    this.title.set(data.title ?? 'Dossiers');
    // Optional incoming filter (Bloc 8 — Détail véhicule "Voir tous les dossiers de ce véhicule").
    const vehicleId = Number(this.route.snapshot.queryParamMap.get('vehicle_id')) || undefined;
    this.filter = { ...this.filter, status: data.dossierStatus, vehicle_id: vehicleId };
    this.offlineCacheKey = `dossiers-list:${data.dossierStatus ?? 'all'}:${vehicleId ?? 'none'}`;

    this.load();
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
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
    this.importExportService.exportData('dossiers', this.filter).subscribe((blob) => {
      downloadBlob(blob, 'dossiers_export.xlsx');
    });
  }

  protected onExportAll(): void {
    if (this.blockIfOffline()) {
      return;
    }
    this.importExportService.exportData('dossiers', {}, true).subscribe((blob) => {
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
        this.dossierService.delete(dossier.id).subscribe(() => {
          this.notifications.success('Dossier supprimé.');
          this.load();
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    // Client/vehicle/processTemplate come straight from the eager-loaded resource
    // fields (see DossierController@index) — no separate bulk fetches needed.
    this.dossierService.list(this.filter).subscribe({
      next: (dossiers) => {
        const rows = dossiers.data.map((d) =>
          redactDossierFinancials({
            ...d,
            clientName: d.client?.displayName ?? `Client #${d.clientId}`,
            vehicleLabel: d.vehicle ? `${d.vehicle.marque} ${d.vehicle.modele}` : `Véhicule #${d.vehicleId}`,
            processTemplateLabel: d.processTemplate?.label ?? `Modèle #${d.processTemplateId}`,
          })
        );
        this.rows.set(rows);
        this.meta.set(dossiers.meta);
        this.loading.set(false);
        this.offlineMode.set(false);
        this.offlineCache.save<DossierListSnapshot>(this.offlineCacheKey, { rows, meta: dossiers.meta });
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
