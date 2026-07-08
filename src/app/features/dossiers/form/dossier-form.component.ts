import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DossierService } from '../data/dossier.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

@Component({
  selector: 'app-dossier-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent],
  templateUrl: './dossier-form.component.html',
  styleUrl: './dossier-form.component.scss',
})
export class DossierFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dossierService = inject(DossierService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly clients = signal<Client[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly vehiclesLoading = signal(false);
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);

  protected readonly form = this.fb.group({
    clientId: this.fb.control<number | null>(null, Validators.required),
    vehicleId: this.fb.control<number | null>(null, Validators.required),
    processTemplateId: this.fb.control<number | null>(null, Validators.required),
  });

  ngOnInit(): void {
    this.clientService.list({ per_page: 100 }).subscribe((response) => this.clients.set(response.data));
    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => this.processTemplates.set(response.data));

    this.form.controls.clientId.valueChanges.subscribe((clientId) => {
      this.form.controls.vehicleId.setValue(null);
      this.vehicles.set([]);
      if (clientId) {
        this.vehiclesLoading.set(true);
        this.vehicleService
          .list({ client_id: clientId, per_page: 100 })
          .subscribe({
            next: (response) => {
              this.vehicles.set(response.data);
              this.vehiclesLoading.set(false);
            },
            error: () => this.vehiclesLoading.set(false),
          });
      }
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.dossierService
      .createOne({
        clientId: raw.clientId!,
        vehicleId: raw.vehicleId!,
        processTemplateId: raw.processTemplateId!,
      })
      .subscribe({
        next: (dossier) => {
          this.notifications.success('Dossier créé.');
          this.router.navigate(['/dossiers', dossier.id]);
        },
        error: () => this.saving.set(false),
      });
  }
}
