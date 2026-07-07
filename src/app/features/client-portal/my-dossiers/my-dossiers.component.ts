import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataTableComponent, EmptyStateComponent, TableColumn } from '../../../shared';
import { PortalDossierService } from '../data/portal-dossier.service';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { BaseFilter } from '../../../core/models/common/base-filter.model';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { PaginationMeta } from '../../../core/models/common/pagination.model';

@Component({
  selector: 'app-my-dossiers',
  imports: [RouterLink, DataTableComponent, EmptyStateComponent],
  templateUrl: './my-dossiers.component.html',
  styleUrl: './my-dossiers.component.scss',
})
export class MyDossiersComponent implements OnInit {
  private readonly portalDossierService = inject(PortalDossierService);

  protected readonly rows = signal<Dossier[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);

  private filter: BaseFilter = { page: 1, per_page: 10 };

  protected readonly columns: TableColumn<Dossier>[] = [
    { key: 'reference', label: 'Référence' },
    { key: 'statut', label: 'Statut', value: (row) => DOSSIER_STATUS_LABELS[row.statut]?.label ?? row.statut },
    { key: 'etapeCourante', label: 'Étape' },
    {
      key: 'dateCreation',
      label: 'Créé le',
      value: (row) => new Date(row.dateCreation).toLocaleDateString('fr-FR'),
    },
  ];

  ngOnInit(): void {
    this.load();
  }

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.portalDossierService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
