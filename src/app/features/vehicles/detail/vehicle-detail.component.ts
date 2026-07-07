import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { VehicleService } from '../data/vehicle.service';
import { ClientService } from '../../clients/data/client.service';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { Client } from '../../../core/models/client/client.model';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-vehicle-detail',
  imports: [RouterLink],
  templateUrl: './vehicle-detail.component.html',
  styleUrl: './vehicle-detail.component.scss',
})
export class VehicleDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly vehicleService = inject(VehicleService);
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);

  protected readonly vehicle = signal<Vehicle | null>(null);
  protected readonly client = signal<Client | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.load(id);
    });
  }

  protected deleteVehicle(): void {
    const vehicle = this.vehicle();
    if (!vehicle) {
      return;
    }
    if (!window.confirm(`Supprimer le véhicule "${vehicle.marque} ${vehicle.modele}" ?`)) {
      return;
    }
    this.vehicleService.delete(vehicle.id).subscribe(() => {
      this.notifications.success('Véhicule supprimé.');
      this.router.navigate(['/vehicles']);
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
}
