import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataTableComponent, EmptyStateComponent, SortChange, TableColumn } from '../../../shared';
import { ClientService } from '../data/client.service';
import { Client } from '../../../core/models/client/client.model';
import { ClientFilter } from '../../../core/models/client/client-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-client-list',
  imports: [RouterLink, DataTableComponent, EmptyStateComponent],
  templateUrl: './client-list.component.html',
  styleUrl: './client-list.component.scss',
})
export class ClientListComponent implements OnInit {
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);

  protected readonly rows = signal<Client[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');

  private filter: ClientFilter = { page: 1, per_page: 10 };

  protected readonly columns: TableColumn<Client>[] = [
    { key: 'type', label: 'Type', sortable: true },
    { key: 'nom', label: 'Nom', sortable: true },
    { key: 'prenom', label: 'Prénom', value: (row) => row.prenom ?? '-' },
    { key: 'raisonSociale', label: 'Raison sociale', value: (row) => row.raisonSociale ?? '-' },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'telephone', label: 'Téléphone', value: (row) => row.telephone ?? '-' },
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

  protected deleteClient(client: Client): void {
    if (!window.confirm(`Supprimer le client "${client.nom}" ?`)) {
      return;
    }
    this.clientService.delete(client.id).subscribe(() => {
      this.notifications.success('Client supprimé.');
      this.load();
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
