import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PortalDossierService } from '../data/portal-dossier.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { PortalProcessTemplateService } from '../data/portal-process-template.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Vehicle, VehicleType } from '../../../core/models/vehicle/vehicle.model';
import { DossierType, ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import {
  DsSearchableSelectComponent,
  SearchableSelectOption,
} from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { DraftRecoveryBannerComponent } from '../../../shared';
import { FormDraftHandle, FormDraftService } from '../../../core/services/form-draft.service';

const DOSSIER_TYPE_LABELS: Record<DossierType, string> = {
  [DossierType.CarteGrise]: 'Carte grise',
  [DossierType.Immatriculation]: 'Immatriculation',
  [DossierType.ChangementTitulaire]: 'Changement de titulaire',
  [DossierType.VehiculeImporte]: 'Véhicule importé',
};

@Component({
  selector: 'app-dossier-request',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent, DsBadgeComponent, DsSearchableSelectComponent, DraftRecoveryBannerComponent],
  templateUrl: './dossier-request.component.html',
  styleUrl: './dossier-request.component.scss',
})
export class DossierRequestComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly portalDossierService = inject(PortalDossierService);
  private readonly portalVehicleService = inject(PortalVehicleService);
  private readonly portalProcessTemplateService = inject(PortalProcessTemplateService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formDraftService = inject(FormDraftService);
  private readonly destroyRef = inject(DestroyRef);
  /** Only the "add a new vehicle inline" form is autosaved — the other form's two fields are plain selects, nothing free-typed to protect. */
  protected draft!: FormDraftHandle;

  protected readonly saving = signal(false);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly vehiclesLoading = signal(true);
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  protected readonly selectedTemplate = signal<ProcessTemplate | null>(null);
  /** Toggles between "pick an existing vehicle" and "add a new one inline" — defaults to add-mode when the client has none on file yet. */
  protected readonly addingVehicle = signal(false);
  protected readonly vehicleTypes = Object.values(VehicleType);

  /** ds-searchable-select options for Véhicule — already scoped to "my own vehicles" (small, bounded set), simple client-side filtering, no suggestions (portal users have no récents/fréquents signal). */
  protected readonly vehicleOptions = computed<SearchableSelectOption[]>(() =>
    this.vehicles().map((v) => ({ id: v.id, label: `${v.marque} ${v.modele} · ${v.immatriculation || 'sans plaque'}` }))
  );

  protected readonly form = this.fb.group({
    vehicleId: this.fb.control<number | null>(null),
    processTemplateId: this.fb.control<number | null>(null, Validators.required),
  });

  protected readonly newVehicleForm = this.fb.group({
    marque: ['', [Validators.required, Validators.maxLength(100)]],
    modele: ['', [Validators.required, Validators.maxLength(100)]],
    type: this.fb.control<VehicleType | ''>('', Validators.required),
    immatriculation: [''],
    vin: [''],
    dateMiseEnCirculation: [''],
  });

  ngOnInit(): void {
    this.draft = this.formDraftService.attach('dossier-request', this.newVehicleForm, this.destroyRef);
    if (this.draft.draftAvailable()) {
      // Surface the "add a new vehicle" section up front so the recovery banner + restored
      // fields are actually visible, rather than hidden behind the existing-vehicle picker.
      this.addingVehicle.set(true);
    }

    // Prefill from query params ("Refaire une demande similaire" / renewal reminder) —
    // applied only once the matching entity is confirmed present in the loaded list,
    // so a stale or foreign id silently no-ops instead of selecting nothing.
    const prefillVehicleId = Number(this.route.snapshot.queryParamMap.get('vehicleId')) || null;
    const prefillTemplateId = Number(this.route.snapshot.queryParamMap.get('processTemplateId')) || null;

    this.vehiclesLoading.set(true);
    this.portalVehicleService.list().subscribe({
      next: (vehicles) => {
        this.vehicles.set(vehicles);
        this.vehiclesLoading.set(false);
        if (prefillVehicleId && vehicles.some((v) => v.id === prefillVehicleId)) {
          this.form.controls.vehicleId.setValue(prefillVehicleId);
        } else if (vehicles.length === 0) {
          this.addingVehicle.set(true);
        }
      },
      error: () => this.vehiclesLoading.set(false),
    });

    this.portalProcessTemplateService.list().subscribe((templates) => {
      this.processTemplates.set(templates);
      if (prefillTemplateId && templates.some((t) => t.id === prefillTemplateId)) {
        this.form.controls.processTemplateId.setValue(prefillTemplateId);
      }
    });

    this.form.controls.processTemplateId.valueChanges.subscribe((id) => {
      // Native <select> change events hand back the option's DOM value as a
      // string, not the numeric FormControl value — coerce before comparing
      // (same pattern as the staff dossier-form).
      const numericId = id === null ? null : Number(id);
      this.selectedTemplate.set(this.processTemplates().find((t) => t.id === numericId) ?? null);
    });
  }

  protected dossierTypeLabel(type: DossierType): string {
    return DOSSIER_TYPE_LABELS[type] ?? type;
  }

  protected totalDelaiJours(template: ProcessTemplate): number {
    return template.etapes.reduce((sum, e) => sum + (e.delaiJours ?? 0), 0);
  }

  protected toggleAddVehicle(): void {
    this.addingVehicle.update((v) => !v);
    this.form.controls.vehicleId.setValue(null);
  }

  protected submit(): void {
    const addingVehicle = this.addingVehicle();

    if (this.form.controls.processTemplateId.invalid || (addingVehicle && this.newVehicleForm.invalid) || (!addingVehicle && !this.form.controls.vehicleId.value)) {
      this.form.markAllAsTouched();
      this.newVehicleForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);

    if (addingVehicle) {
      const raw = this.newVehicleForm.getRawValue();
      this.portalVehicleService
        .createOne({
          marque: raw.marque,
          modele: raw.modele,
          type: raw.type as VehicleType,
          immatriculation: raw.immatriculation || undefined,
          vin: raw.vin || undefined,
          dateMiseEnCirculation: raw.dateMiseEnCirculation || undefined,
        })
        .subscribe({
          next: (vehicle) => this.createDossier(vehicle.id),
          error: () => this.saving.set(false),
        });
    } else {
      this.createDossier(this.form.controls.vehicleId.value!);
    }
  }

  private createDossier(vehicleId: number): void {
    const processTemplateId = this.form.controls.processTemplateId.value!;
    this.portalDossierService.createOne({ vehicleId, processTemplateId }).subscribe({
      next: (dossier) => {
        this.notifications.success('Votre demande a été envoyée.');
        this.draft.clear();
        this.router.navigate(['/portal', dossier.id]);
      },
      error: () => this.saving.set(false),
    });
  }
}
