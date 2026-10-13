import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { expiryStatus } from '../../../core/utils/expiry-status.util';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { portalStateView } from '../portal-status.util';

/**
 * Read-only vehicle sheet of the client portal — identity, échéances and démarches. Shared by "Mes véhicules"
 * (right pane / bottom sheet) and "Mes titulaires" (drawer), so both show exactly the same thing.
 */
@Component({
  selector: 'app-portal-vehicle-fiche',
  imports: [DatePipe, RouterLink, DsBadgeComponent],
  templateUrl: './vehicle-fiche.component.html',
  styleUrl: './vehicle-fiche.component.scss',
})
export class VehicleFicheComponent {
  readonly vehicle = input.required<Vehicle>();
  /** The démarches run on this vehicle. */
  readonly dossiers = input<Dossier[]>([]);

  protected readonly typeIcon = vehicleTypeIcon;
  protected readonly typeLabel = vehicleTypeLabel;
  protected readonly expiry = expiryStatus;
  protected readonly stateView = portalStateView;

  protected title(vehicle: Vehicle): string {
    return `${vehicle.marque} ${vehicle.modele}`.trim();
  }

  protected year(vehicle: Vehicle): string | null {
    return vehicle.dateMiseEnCirculation ? vehicle.dateMiseEnCirculation.slice(0, 4) : null;
  }
}
