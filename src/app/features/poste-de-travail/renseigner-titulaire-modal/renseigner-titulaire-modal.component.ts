import { Component, effect, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import {
  DsSearchableSelectComponent,
  SearchableSelectOption,
  SearchableSelectSuggestions,
} from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { TitulaireService } from '../../vehicles/data/titulaire.service';
import { NotificationService } from '../../../core/services/notification.service';
import { TitulaireType } from '../../../core/models/titulaire/titulaire.model';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';

/**
 * "Renseigner le titulaire" priority action / menu item — a third-party titulaire lives on
 * `Vehicle`, not `Dossier` (see Vehicle.titulaire / VehicleController::update()), so this reuses
 * the exact same "titulaire existant vs nouveau tiers" fields already built on
 * `vehicle-form.component.ts` (search/suggestions/loadAll on TitulaireService, same payload
 * shape sent to `VehicleService.updateOne()`) rather than inventing a second flow. Fetches the
 * full Vehicle on open (the dossier's own `vehicle` field is only a display summary, missing
 * `updatedAt` needed for the optimistic-lock write).
 */
@Component({
  selector: 'app-renseigner-titulaire-modal',
  imports: [ModalShellComponent, ReactiveFormsModule, DsSearchableSelectComponent],
  templateUrl: './renseigner-titulaire-modal.component.html',
  styleUrl: './renseigner-titulaire-modal.component.scss',
})
export class RenseignerTitulaireModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly vehicleService = inject(VehicleService);
  private readonly titulaireService = inject(TitulaireService);
  private readonly notifications = inject(NotificationService);

  readonly open = input(false);
  readonly dossier = input<Dossier | null>(null);

  readonly closed = output<void>();
  /** Emits the updated dossier's vehicle summary is not enough to patch the row — the caller
   * re-fetches the full dossier the same way the assign modal does. */
  readonly titulaireRenseigne = output<void>();

  protected readonly saving = signal(false);
  protected readonly loadingVehicle = signal(false);
  protected readonly titulaireTypes = Object.values(TitulaireType);
  private vehicle: Vehicle | null = null;

  protected readonly mode = signal<'existant' | 'nouveau'>('existant');
  protected readonly titulaireInitialOption = signal<SearchableSelectOption | null>(null);

  protected readonly form = this.fb.group({
    titulaireId: this.fb.control<number | null>(null),
    titulaireType: this.fb.control<TitulaireType | ''>(''),
    titulaireNom: [''],
    titulairePrenom: [''],
    titulaireNomLegal: [''],
    titulaireTelephone: [''],
  });

  protected readonly titulaireSearch = (query: string): Observable<SearchableSelectOption[]> =>
    this.titulaireService
      .list({ search: query, per_page: 20 })
      .pipe(map((response) => response.data.map((t) => ({ id: t.id, label: t.displayName }))));

  protected readonly titulaireSuggestions = (): Observable<SearchableSelectSuggestions> => this.titulaireService.suggestions();

  protected readonly titulaireLoadAll = (offset: number, limit: number): Observable<SearchableSelectOption[]> =>
    this.titulaireService
      .list({ page: Math.floor(offset / limit) + 1, per_page: limit })
      .pipe(map((response) => response.data.map((t) => ({ id: t.id, label: t.displayName }))));

  constructor() {
    effect(() => {
      const dossier = this.dossier();
      if (this.open() && dossier) {
        this.mode.set('existant');
        this.titulaireInitialOption.set(null);
        this.form.reset({ titulaireId: null, titulaireType: '', titulaireNom: '', titulairePrenom: '', titulaireNomLegal: '', titulaireTelephone: '' });
        this.loadingVehicle.set(true);
        this.vehicleService.get(dossier.vehicleId).subscribe({
          next: (v) => {
            this.vehicle = v;
            this.loadingVehicle.set(false);
          },
          error: () => this.loadingVehicle.set(false),
        });
      }
    });
  }

  protected submit(): void {
    if (!this.vehicle) {
      return;
    }
    const raw = this.form.getRawValue();
    if (this.mode() === 'existant' && !raw.titulaireId) {
      return;
    }
    if (this.mode() === 'nouveau' && !raw.titulaireNom && !raw.titulaireNomLegal) {
      this.notifications.error('Renseignez au moins le nom ou la raison sociale du titulaire.');
      return;
    }

    const payload: Partial<Vehicle> & Record<string, unknown> = { estTitulaire: false };
    if (this.mode() === 'existant') {
      payload['titulaireId'] = raw.titulaireId ?? undefined;
    } else {
      payload['titulaireType'] = raw.titulaireType || undefined;
      payload['titulaireNom'] = raw.titulaireNom || undefined;
      payload['titulairePrenom'] = raw.titulairePrenom || undefined;
      payload['titulaireNomLegal'] = raw.titulaireNomLegal || undefined;
      payload['titulaireTelephone'] = raw.titulaireTelephone || undefined;
    }

    this.saving.set(true);
    this.vehicleService.updateOne(this.vehicle.id, payload, this.vehicle.updatedAt).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success('Titulaire renseigné.');
        this.titulaireRenseigne.emit();
        this.closed.emit();
      },
      error: () => {
        this.saving.set(false);
        this.notifications.error("L'enregistrement du titulaire a échoué.");
      },
    });
  }
}
