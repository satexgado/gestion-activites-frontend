import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataTableComponent, EmptyStateComponent, SortChange, TableColumn } from '../../../shared';
import { VehicleService } from '../data/vehicle.service';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { VehicleFilter } from '../../../core/models/vehicle/vehicle-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-vehicle-list',
  imports: [RouterLink, DataTableComponent, EmptyStateComponent],
  templateUrl: './vehicle-list.component.html',
  styleUrl: './vehicle-list.component.scss',
})
export class VehicleListComponent implements OnInit {
  private readonly vehicleService = inject(VehicleService);
  private readonly notifications = inject(NotificationService);

  protected readonly rows = signal<Vehicle[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');

  private filter: VehicleFilter = { page: 1, per_page: 10 };

  protected readonly columns: TableColumn<Vehicle>[] = [
    { key: 'immatriculation', label: 'Immatriculation', sortable: true, value: (row) => row.immatriculation ?? '-' },
    { key: 'marque', label: 'Marque', sortable: true },
    { key: 'modele', label: 'Modèle', sortable: true },
    { key: 'type', label: 'Type' },
    { key: 'dateMiseEnCirculation', label: 'Mise en circulation', value: (row) => row.dateMiseEnCirculation ?? '-' },
  ];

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

  protected onSortChange(change: SortChange): void {
    this.filter = { ...this.filter, sort: change.sort, direction: change.direction };
    this.load();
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
    this.vehicleService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
