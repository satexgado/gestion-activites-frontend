import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DataTableComponent, EmptyStateComponent, SortChange, TableColumn } from '../../../shared';
import { DossierService } from '../data/dossier.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { Dossier, DossierFilter } from '../../../core/models/dossier/dossier.model';
import { DOSSIER_STATUS_LABELS, AppRouteData } from '../../../core/config/route-data.types';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-dossier-list',
  imports: [RouterLink, DataTableComponent, EmptyStateComponent],
  templateUrl: './dossier-list.component.html',
  styleUrl: './dossier-list.component.scss',
})
export class DossierListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly dossierService = inject(DossierService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly notifications = inject(NotificationService);

  protected readonly rows = signal<Dossier[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly title = signal('Dossiers');

  private clientNames = new Map<number, string>();
  private vehicleLabels = new Map<number, string>();
  private filter: DossierFilter = { page: 1, per_page: 10 };

  protected readonly columns: TableColumn<Dossier>[] = [
    { key: 'reference', label: 'Référence', sortable: true },
    { key: 'clientId', label: 'Client', value: (row) => this.clientNames.get(row.clientId) ?? `#${row.clientId}` },
    { key: 'vehicleId', label: 'Véhicule', value: (row) => this.vehicleLabels.get(row.vehicleId) ?? `#${row.vehicleId}` },
    { key: 'statut', label: 'Statut', value: (row) => DOSSIER_STATUS_LABELS[row.statut]?.label ?? row.statut },
    { key: 'etapeCourante', label: 'Étape' },
    {
      key: 'dateCreation',
      label: 'Créé le',
      sortable: true,
      value: (row) => new Date(row.dateCreation).toLocaleDateString('fr-FR'),
    },
  ];

  ngOnInit(): void {
    const data = this.route.snapshot.data as AppRouteData;
    this.title.set(data.title ?? 'Dossiers');
    this.filter = { ...this.filter, status: data.dossierStatus };

    this.clientService.list({ per_page: 100 }).subscribe((response) => {
      response.data.forEach((c) => this.clientNames.set(c.id, `${c.nom} ${c.prenom ?? ''}`.trim()));
    });
    this.vehicleService.list({ per_page: 100 }).subscribe((response) => {
      response.data.forEach((v) => this.vehicleLabels.set(v.id, `${v.marque} ${v.modele}`));
    });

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

  protected deleteDossier(dossier: Dossier): void {
    if (!window.confirm(`Supprimer le dossier "${dossier.reference}" ?`)) {
      return;
    }
    this.dossierService.delete(dossier.id).subscribe(() => {
      this.notifications.success('Dossier supprimé.');
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.dossierService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
