import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { expiryStatus } from '../../../core/utils/expiry-status.util';
import { matchesSearch } from '../../../core/utils/normalize-for-search.util';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { InfiniteScrollSentinelComponent } from '../../../shared/ui/infinite-scroll-sentinel/infinite-scroll-sentinel.component';
import { createWindowedList } from '../../../core/utils/windowed-list.util';
import { PortalDossierService } from '../data/portal-dossier.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { FleetSwitchComponent } from '../fleet-switch/fleet-switch.component';
import { VehicleFicheComponent } from '../vehicle-fiche/vehicle-fiche.component';

const COMPACT_QUERY = '(max-width: 900px)';

/**
 * "Mes véhicules" — read-only master-detail: the client's vehicles on the left, the selected one's
 * identity, échéances (carte grise, contrôle technique, assurance) and démarches on the right
 * (a bottom sheet on phones).
 */
@Component({
  selector: 'app-my-vehicles',
  imports: [EmptyStateComponent, ModalShellComponent, FleetSwitchComponent, VehicleFicheComponent, InfiniteScrollSentinelComponent],
  templateUrl: './my-vehicles.component.html',
  styleUrl: './my-vehicles.component.scss',
})
export class MyVehiclesComponent implements OnInit {
  private readonly vehicleService = inject(PortalVehicleService);
  private readonly dossierService = inject(PortalDossierService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly typeIcon = vehicleTypeIcon;
  protected readonly typeLabel = vehicleTypeLabel;

  protected readonly compact = signal(window.matchMedia(COMPACT_QUERY).matches);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly dossiers = signal<Dossier[]>([]);
  protected readonly search = signal('');
  protected readonly selectedId = signal<number | null>(null);
  protected readonly sheetOpen = signal(false);

  protected readonly filtered = computed(() => {
    const query = this.search();
    return this.vehicles().filter((v) =>
      matchesSearch([v.marque, v.modele, v.immatriculation, v.vin, vehicleTypeLabel(v.type), this.year(v), v.titulaire?.displayName], query)
    );
  });

  /** Progressive rendering (infinite scroll on the display side): search, filters and counts keep covering the whole list. */
  protected readonly shown = createWindowedList(this.filtered);

  protected readonly selected = computed(() => this.vehicles().find((v) => v.id === this.selectedId()) ?? null);
  protected readonly selectedDossiers = computed(() => this.dossiers().filter((d) => d.vehicleId === this.selectedId()));

  constructor() {
    const query = window.matchMedia(COMPACT_QUERY);
    const onChange = (e: MediaQueryListEvent) => this.compact.set(e.matches);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
  }

  ngOnInit(): void {
    forkJoin({
      vehicles: this.vehicleService.list(),
      dossiers: this.dossierService.listAll().pipe(catchError(() => of([] as Dossier[]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ vehicles, dossiers }) => {
          this.vehicles.set(vehicles);
          this.dossiers.set(dossiers);
          if (!this.compact() && vehicles.length > 0) {
            this.selectedId.set(vehicles[0].id);
          }
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  protected onSearch(value: string): void {
    this.search.set(value);
  }

  protected select(vehicle: Vehicle): void {
    this.selectedId.set(vehicle.id);
    this.sheetOpen.set(this.compact());
  }

  protected closeSheet(): void {
    this.sheetOpen.set(false);
  }

  protected title(vehicle: Vehicle): string {
    return `${vehicle.marque} ${vehicle.modele}`.trim();
  }

  protected year(vehicle: Vehicle): string | null {
    return vehicle.dateMiseEnCirculation ? vehicle.dateMiseEnCirculation.slice(0, 4) : null;
  }

  /** Worst échéance tier of a vehicle, for the dot on its list row (null when none is on record). */
  protected worstTone(vehicle: Vehicle): 'danger' | 'warning' | 'success' | null {
    const tiers = (vehicle.echeances ?? []).filter((e) => e.dateExpiration).map((e) => expiryStatus(e.dateExpiration).variant);
    if (tiers.includes('danger')) return 'danger';
    if (tiers.includes('warning')) return 'warning';
    return tiers.length > 0 ? 'success' : null;
  }
}
