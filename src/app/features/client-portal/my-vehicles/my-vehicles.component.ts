import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { EmptyStateComponent, FileUploadComponent, FileUploadValue } from '../../../shared';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Vehicle, VehicleEcheance } from '../../../core/models/vehicle/vehicle.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { expiryStatus } from '../../../core/utils/expiry-status.util';

/** Composite key identifying one échéance form slot across all vehicle cards. */
function slotKey(vehicleId: number, documentTypeId: number): string {
  return `${vehicleId}-${documentTypeId}`;
}

/**
 * "Mes véhicules" — each vehicle as its own entity with its 3 échéances
 * (carte grise/contrôle technique/assurance), not just a dossier filter. An
 * échéance sourced from a validated démarche ('dossier') offers "Renouveler"
 * (prefills /portal/demande, same as my-dossiers.component.ts's renewRequest());
 * one with no dossier backing it, or already attached directly ('direct'),
 * offers a small inline upload form calling PortalVehicleService.attachDocument().
 */
@Component({
  selector: 'app-my-vehicles',
  imports: [RouterLink, DatePipe, ReactiveFormsModule, EmptyStateComponent, DsCardComponent, DsBadgeComponent, FileUploadComponent],
  templateUrl: './my-vehicles.component.html',
  styleUrl: './my-vehicles.component.scss',
})
export class MyVehiclesComponent implements OnInit {
  private readonly portalVehicleService = inject(PortalVehicleService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly loading = signal(true);
  protected readonly expiryStatus = expiryStatus;

  /** Which échéance's inline form is currently open, at most one at a time. */
  protected readonly openSlot = signal<string | null>(null);
  protected readonly submittingSlot = signal<string | null>(null);
  private readonly fileControls = new Map<string, FormControl<FileUploadValue | null>>();
  private readonly dateControls = new Map<string, FormControl<string>>();

  ngOnInit(): void {
    this.load();
  }

  protected vehicleLabel(vehicle: Vehicle): string {
    return `${vehicle.marque} ${vehicle.modele}`;
  }

  protected fileControlFor(vehicle: Vehicle, echeance: VehicleEcheance): FormControl<FileUploadValue | null> {
    const key = slotKey(vehicle.id, echeance.documentTypeId);
    if (!this.fileControls.has(key)) {
      this.fileControls.set(key, new FormControl<FileUploadValue | null>(null));
    }
    return this.fileControls.get(key)!;
  }

  protected dateControlFor(vehicle: Vehicle, echeance: VehicleEcheance): FormControl<string> {
    const key = slotKey(vehicle.id, echeance.documentTypeId);
    if (!this.dateControls.has(key)) {
      this.dateControls.set(key, new FormControl<string>('', { nonNullable: true }));
    }
    return this.dateControls.get(key)!;
  }

  protected isSlotOpen(vehicle: Vehicle, echeance: VehicleEcheance): boolean {
    return this.openSlot() === slotKey(vehicle.id, echeance.documentTypeId);
  }

  protected isSlotSubmitting(vehicle: Vehicle, echeance: VehicleEcheance): boolean {
    return this.submittingSlot() === slotKey(vehicle.id, echeance.documentTypeId);
  }

  protected toggleSlot(vehicle: Vehicle, echeance: VehicleEcheance): void {
    const key = slotKey(vehicle.id, echeance.documentTypeId);
    this.openSlot.set(this.openSlot() === key ? null : key);
  }

  protected renewEcheance(vehicle: Vehicle, echeance: VehicleEcheance): void {
    if (!echeance.processTemplateId) {
      return;
    }
    this.router.navigate(['/portal/demande'], {
      queryParams: { vehicleId: vehicle.id, processTemplateId: echeance.processTemplateId },
    });
  }

  protected submitEcheance(vehicle: Vehicle, echeance: VehicleEcheance): void {
    const key = slotKey(vehicle.id, echeance.documentTypeId);
    const file = this.fileControlFor(vehicle, echeance).value?.file;
    const dateExpiration = this.dateControlFor(vehicle, echeance).value;
    if (!file || !dateExpiration) {
      return;
    }
    this.submittingSlot.set(key);
    this.portalVehicleService
      .attachDocument(vehicle.id, { documentTypeId: echeance.documentTypeId, dateExpiration, file })
      .subscribe({
        next: (updated) => {
          this.vehicles.update((list) => list.map((v) => (v.id === updated.id ? updated : v)));
          this.fileControls.delete(key);
          this.dateControls.delete(key);
          this.openSlot.set(null);
          this.submittingSlot.set(null);
          this.notifications.success('Document ajouté.');
        },
        error: () => {
          this.submittingSlot.set(null);
          this.notifications.error("Impossible d'ajouter ce document.");
        },
      });
  }

  private load(): void {
    this.loading.set(true);
    this.portalVehicleService.list().subscribe({
      next: (vehicles) => {
        this.vehicles.set(vehicles);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Impossible de charger vos véhicules.');
      },
    });
  }
}
