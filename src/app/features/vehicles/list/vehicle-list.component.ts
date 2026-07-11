import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { EmptyStateComponent } from '../../../shared';
import { VehicleService } from '../data/vehicle.service';
import { ClientService } from '../../clients/data/client.service';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { VehicleFilter } from '../../../core/models/vehicle/vehicle-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../core/utils/download-blob.util';

/** Vehicle row with its owner's name resolved up front — never looked up imperatively at render time (see load()). */
interface VehicleRow extends Vehicle {
  ownerName: string;
}

@Component({
  selector: 'app-vehicle-list',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsAvatarComponent, DsPaginationComponent],
  templateUrl: './vehicle-list.component.html',
  styleUrl: './vehicle-list.component.scss',
})
export class VehicleListComponent implements OnInit {
  private readonly vehicleService = inject(VehicleService);
  private readonly clientService = inject(ClientService);
  private readonly importExportService = inject(ImportExportService);
  private readonly notifications = inject(NotificationService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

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
    this.importExportService.exportData('vehicles', this.filter).subscribe((blob) => {
      downloadBlob(blob, 'vehicles_export.xlsx');
    });
  }

  protected onExportAll(): void {
    this.importExportService.exportData('vehicles', {}, true).subscribe((blob) => {
      downloadBlob(blob, 'vehicles_export.xlsx');
    });
  }

  protected deleteVehicle(vehicle: Vehicle): void {
    if (!window.confirm(`Supprimer le véhicule "${vehicle.marque} ${vehicle.modele}" ?`)) {
      return;
    }
    this.vehicleService.delete(vehicle.id).subscribe(() => {
      this.notifications.success('Véhicule supprimé.');
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    // Resolve owner names into each row before rows ever hits the signal —
    // no imperative Map lookup at render time, so there's nothing left to
    // change out from under a completed change-detection pass (NG0100).
    forkJoin({
      vehicles: this.vehicleService.list(this.filter),
      clients: this.clientService.list({ per_page: 100 }),
    }).subscribe({
      next: ({ vehicles, clients }) => {
        const clientNames = new Map(clients.data.map((c) => [c.id, `${c.nom} ${c.prenom ?? ''}`.trim()]));
        this.rows.set(
          vehicles.data.map((v) => ({ ...v, ownerName: clientNames.get(v.clientId) ?? `Client #${v.clientId}` }))
        );
        this.meta.set(vehicles.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
