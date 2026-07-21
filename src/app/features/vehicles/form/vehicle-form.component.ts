import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { VehicleService } from '../data/vehicle.service';
import { ClientService } from '../../clients/data/client.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Vehicle, VehicleType } from '../../../core/models/vehicle/vehicle.model';
import { clientDisplayName } from '../../../core/utils/client-display-name.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import {
  DsSearchableSelectComponent,
  SearchableSelectOption,
  SearchableSelectSuggestions,
} from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';

@Component({
  selector: 'app-vehicle-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent, DsSearchableSelectComponent],
  templateUrl: './vehicle-form.component.html',
  styleUrl: './vehicle-form.component.scss',
})
export class VehicleFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly vehicleService = inject(VehicleService);
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly vehicleTypes = Object.values(VehicleType);

  /** Edit mode (or query-param preselect) fallback label — the client picked isn't
   * necessarily among the last search results/suggestions the searchable select has seen. */
  protected readonly clientInitialOption = signal<SearchableSelectOption | null>(null);

  /** Client is a long/growing list — debounced server search instead of a full preload. */
  protected readonly clientSearch = (query: string): Observable<SearchableSelectOption[]> =>
    this.clientService
      .list({ search: query, per_page: 20 })
      .pipe(map((response) => response.data.map((c) => ({ id: c.id, label: clientDisplayName(c) }))));

  protected readonly clientSuggestions = (): Observable<SearchableSelectSuggestions> => this.clientService.suggestions();

  /** Lazy "Tous" page for the Client combobox — same alphabetical default order as the rest of the app's client list. */
  protected readonly clientLoadAll = (offset: number, limit: number): Observable<SearchableSelectOption[]> =>
    this.clientService
      .list({ page: Math.floor(offset / limit) + 1, per_page: limit })
      .pipe(map((response) => response.data.map((c) => ({ id: c.id, label: clientDisplayName(c) }))));

  /** 17 alphanumeric characters, excluding I/O/Q (ISO 3779) — matches the hint text next to the field. Optional: Validators.pattern only fires on a non-empty value. */
  private static readonly VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/i;

  protected readonly form = this.fb.group({
    clientId: this.fb.control<number | null>(null, Validators.required),
    immatriculation: [''],
    vin: ['', Validators.pattern(VehicleFormComponent.VIN_PATTERN)],
    marque: ['', [Validators.required, Validators.maxLength(100)]],
    modele: ['', [Validators.required, Validators.maxLength(100)]],
    dateMiseEnCirculation: [''],
    type: this.fb.control<VehicleType | ''>('', Validators.required),
  });

  protected invalidFieldsCount(): number {
    return Object.values(this.form.controls).filter((control) => control.invalid).length;
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');

      if (!idParam) {
        this.editingId.set(null);
        this.resetForm();

        const preselectedClientId = this.route.snapshot.queryParamMap.get('clientId');
        if (preselectedClientId) {
          const clientId = Number(preselectedClientId);
          this.form.patchValue({ clientId });
          this.loadClientInitialOption(clientId);
        }
        return;
      }

      const id = Number(idParam);
      this.editingId.set(id);
      this.vehicleService.get(id).subscribe((vehicle) => this.patchForm(vehicle));
    });
  }

  /** Fallback label for the searchable select's edit-mode/preselect display — see `clientInitialOption` doc above. */
  private loadClientInitialOption(clientId: number): void {
    this.clientService.get(clientId).subscribe((client) => {
      this.clientInitialOption.set({ id: client.id, label: clientDisplayName(client) });
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: Partial<Vehicle> = {
      clientId: raw.clientId!,
      immatriculation: raw.immatriculation || undefined,
      vin: raw.vin || undefined,
      marque: raw.marque,
      modele: raw.modele,
      dateMiseEnCirculation: raw.dateMiseEnCirculation || undefined,
      type: raw.type as VehicleType,
    };

    this.saving.set(true);
    const id = this.editingId();
    const request = id ? this.vehicleService.updateOne(id, payload) : this.vehicleService.createOne(payload);

    request.subscribe({
      next: () => {
        this.notifications.success(id ? 'Véhicule modifié.' : 'Véhicule créé.');
        this.router.navigate(['/vehicles']);
      },
      error: () => this.saving.set(false),
    });
  }

  private resetForm(): void {
    this.form.reset({
      clientId: null,
      immatriculation: '',
      vin: '',
      marque: '',
      modele: '',
      dateMiseEnCirculation: '',
      type: '',
    });
  }

  private patchForm(vehicle: Vehicle): void {
    this.form.patchValue({
      clientId: vehicle.clientId,
      immatriculation: vehicle.immatriculation ?? '',
      vin: vehicle.vin ?? '',
      marque: vehicle.marque,
      modele: vehicle.modele,
      dateMiseEnCirculation: vehicle.dateMiseEnCirculation ?? '',
      type: vehicle.type,
    });
    this.loadClientInitialOption(vehicle.clientId);
  }
}
