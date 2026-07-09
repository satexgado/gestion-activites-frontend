import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { ClientService } from '../data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';

@Component({
  selector: 'app-client-detail',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsAvatarComponent],
  templateUrl: './client-detail.component.html',
  styleUrl: './client-detail.component.scss',
})
export class ClientDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly notifications = inject(NotificationService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  protected readonly client = signal<Client | null>(null);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly loading = signal(true);
  protected readonly vehiclesLoading = signal(true);

  protected readonly typeIcon = vehicleTypeIcon;
  protected readonly typeLabel = vehicleTypeLabel;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.loadClient(id);
      this.loadVehicles(id);
    });
  }

  protected displayName(client: Client): string {
    return client.raisonSociale ?? `${client.nom} ${client.prenom ?? ''}`.trim();
  }

  protected deleteClient(): void {
    const client = this.client();
    if (!client) {
      return;
    }
    if (!window.confirm(`Supprimer le client "${this.displayName(client)}" ?`)) {
      return;
    }
    this.clientService.delete(client.id).subscribe(() => {
      this.notifications.success('Client supprimé.');
      this.router.navigate(['/clients']);
    });
  }

  private loadClient(id: number): void {
    this.loading.set(true);
    this.clientService.get(id).subscribe((client) => {
      this.client.set(client);
      this.loading.set(false);
    });
  }

  private loadVehicles(id: number): void {
    this.vehiclesLoading.set(true);
    this.vehicleService.list({ client_id: id, per_page: 50 }).subscribe((response) => {
      this.vehicles.set(response.data);
      this.vehiclesLoading.set(false);
    });
  }
}
