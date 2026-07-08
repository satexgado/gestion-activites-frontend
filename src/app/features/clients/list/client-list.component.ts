import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { ClientService } from '../data/client.service';
import { Client } from '../../../core/models/client/client.model';
import { ClientFilter } from '../../../core/models/client/client-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { NotificationService } from '../../../core/services/notification.service';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';

@Component({
  selector: 'app-client-list',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsAvatarComponent, DsPaginationComponent],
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
  protected readonly sort = signal<string | null>(null);
  protected readonly direction = signal<'asc' | 'desc'>('asc');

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

  protected toggleSort(): void {
    const nextDirection = this.sort() === 'nom' && this.direction() === 'asc' ? 'desc' : 'asc';
    this.sort.set('nom');
    this.direction.set(nextDirection);
    this.filter = { ...this.filter, sort: 'nom', direction: nextDirection };
    this.load();
  }

  protected displayName(client: Client): string {
    return client.raisonSociale ?? `${client.nom} ${client.prenom ?? ''}`.trim();
  }

  protected deleteClient(client: Client): void {
    if (!window.confirm(`Supprimer le client "${this.displayName(client)}" ?`)) {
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
