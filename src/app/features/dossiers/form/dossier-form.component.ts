import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DossierService } from '../data/dossier.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { TarifResolutionService } from '../../tarifs/data/tarif-resolution.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { DossierType, ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { TarifResolutionSpecifique } from '../../../core/models/tarif/tarif-resolution.model';
import { formatFcfa } from '../../../core/utils/currency.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';

const DOSSIER_TYPE_LABELS: Record<DossierType, string> = {
  [DossierType.CarteGrise]: 'Carte grise',
  [DossierType.Immatriculation]: 'Immatriculation',
  [DossierType.ChangementTitulaire]: 'Changement de titulaire',
};

@Component({
  selector: 'app-dossier-form',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DsCardComponent, DsBadgeComponent],
  templateUrl: './dossier-form.component.html',
  styleUrl: './dossier-form.component.scss',
})
export class DossierFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dossierService = inject(DossierService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly tarifResolutionService = inject(TarifResolutionService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly clients = signal<Client[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly vehiclesLoading = signal(false);
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  protected readonly documentTypes = signal<DocumentType[]>([]);
  protected readonly selectedTemplate = signal<ProcessTemplate | null>(null);
  protected readonly montantBase = signal<number | null>(null);
  protected readonly tarifSpecifique = signal<TarifResolutionSpecifique | null>(null);
  protected readonly resolvingTarif = signal(false);
  protected readonly formatFcfa = formatFcfa;

  protected readonly form = this.fb.group({
    clientId: this.fb.control<number | null>(null, Validators.required),
    vehicleId: this.fb.control<number | null>(null, Validators.required),
    processTemplateId: this.fb.control<number | null>(null, Validators.required),
    prix: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
  });

  ngOnInit(): void {
    this.clientService.list({ per_page: 100 }).subscribe((response) => this.clients.set(response.data));
    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => this.processTemplates.set(response.data));
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => this.documentTypes.set(response.data));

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
      this.resolveTarif();
    });

    this.form.controls.processTemplateId.valueChanges.subscribe((id) => {
      // Native <select> change events hand back the option's DOM value as a string
      // (e.g. "3"), not the numeric FormControl value — coerce before comparing.
      const numericId = id === null ? null : Number(id);
      this.selectedTemplate.set(this.processTemplates().find((t) => t.id === numericId) ?? null);
      this.resolveTarif();
    });
  }

  /**
   * Preview only — CreateDossierAction re-resolves the same rates server-side at
   * submit time. Skips overwriting `prix` once the admin has edited it by hand
   * (control.dirty is only set by user interaction, never by our own setValue calls).
   */
  private resolveTarif(): void {
    const clientId = this.form.controls.clientId.value;
    const processTemplateId = this.form.controls.processTemplateId.value;

    if (!clientId || !processTemplateId) {
      this.montantBase.set(null);
      this.tarifSpecifique.set(null);
      return;
    }

    this.resolvingTarif.set(true);
    this.tarifResolutionService.resolve(Number(clientId), Number(processTemplateId)).subscribe({
      next: (resolution) => {
        this.montantBase.set(resolution.montantBase);
        this.tarifSpecifique.set(resolution.tarifSpecifique);
        if (!this.form.controls.prix.dirty) {
          const suggested = resolution.tarifSpecifique?.montant ?? resolution.montantBase;
          this.form.controls.prix.setValue(suggested ?? null);
        }
        this.resolvingTarif.set(false);
      },
      error: () => this.resolvingTarif.set(false),
    });
  }

  protected dossierTypeLabel(type: DossierType): string {
    return DOSSIER_TYPE_LABELS[type] ?? type;
  }

  protected documentTypeLabel(documentTypeId: number): string {
    return this.documentTypes().find((d) => d.id === documentTypeId)?.label ?? `#${documentTypeId}`;
  }

  protected totalDelaiJours(template: ProcessTemplate): number {
    return template.etapes.reduce((sum, e) => sum + (e.delaiJours ?? 0), 0);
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
        prix: raw.prix,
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
