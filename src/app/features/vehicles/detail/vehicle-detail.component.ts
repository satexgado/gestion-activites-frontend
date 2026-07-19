import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { VehicleService } from '../data/vehicle.service';
import { ClientService } from '../../clients/data/client.service';
import { DossierService } from '../../dossiers/data/dossier.service';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { Client } from '../../../core/models/client/client.model';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { EmptyStateComponent } from '../../../shared';

@Component({
  selector: 'app-vehicle-detail',
  imports: [RouterLink, DatePipe, DsCardComponent, DsBadgeComponent, EmptyStateComponent],
  templateUrl: './vehicle-detail.component.html',
  styleUrl: './vehicle-detail.component.scss',
})
export class VehicleDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly vehicleService = inject(VehicleService);
  private readonly clientService = inject(ClientService);
  private readonly dossierService = inject(DossierService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  protected readonly vehicle = signal<Vehicle | null>(null);
  protected readonly client = signal<Client | null>(null);
  protected readonly dossiers = signal<Dossier[]>([]);
  protected readonly loading = signal(true);
  protected readonly dossiersLoading = signal(true);

  protected readonly typeIcon = vehicleTypeIcon;
  protected readonly typeLabel = vehicleTypeLabel;
  protected readonly statusVariant = dossierStatusVariant;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.load(id);
      this.loadDossiers(id);
    });
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected deleteVehicle(): void {
    const vehicle = this.vehicle();
    if (!vehicle) {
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
          this.router.navigate(['/vehicles']);
        });
      });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.vehicleService.get(id).subscribe((vehicle) => {
      this.vehicle.set(vehicle);
      this.loading.set(false);
      this.clientService.get(vehicle.clientId).subscribe((client) => this.client.set(client));
    });
  }

  private loadDossiers(id: number): void {
    this.dossiersLoading.set(true);
    this.dossierService.list({ vehicle_id: id, per_page: 20 }).subscribe((response) => {
      this.dossiers.set(response.data);
      this.dossiersLoading.set(false);
    });
  }
}
