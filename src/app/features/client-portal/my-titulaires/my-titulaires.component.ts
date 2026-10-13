import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { Titulaire } from '../../../core/models/titulaire/titulaire.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { matchesSearch } from '../../../core/utils/normalize-for-search.util';
import { vehicleTypeIcon, vehicleTypeLabel } from '../../../core/utils/vehicle-type.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { DocumentFicheComponent } from '../document-fiche/document-fiche.component';
import { PreviewDrawerComponent } from '../../../shared/ui/preview-drawer/preview-drawer.component';
import { InfiniteScrollSentinelComponent } from '../../../shared/ui/infinite-scroll-sentinel/infinite-scroll-sentinel.component';
import { createWindowedList } from '../../../core/utils/windowed-list.util';
import { PortalDossierService } from '../data/portal-dossier.service';
import { PortalFichierService } from '../data/portal-fichier.service';
import { PortalTitulaireService } from '../data/portal-titulaire.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { DOCUMENT_STATUS_VIEWS } from '../documents/portal-documents.util';
import { FleetSwitchComponent } from '../fleet-switch/fleet-switch.component';
import { VehicleFicheComponent } from '../vehicle-fiche/vehicle-fiche.component';
import { portalStateView } from '../portal-status.util';
import {
  dossiersOfVehicles,
  piecesOfVehicles,
  titulaireInitials,
  titulaireSearchFields,
  titulaireTypeLabel,
  vehiclesOfTitulaire,
} from '../portal-titulaires.util';

const COMPACT_QUERY = '(max-width: 900px)';

/**
 * "Mes titulaires" — read-only master-detail: the people the client's vehicles are registered to (and the client
 * themself, flagged "Vous") on the left; the selected one's identity, vehicles, démarches and documents on the
 * right (a bottom sheet on phones). Everything is derived from data the portal already serves.
 */
@Component({
  selector: 'app-my-titulaires',
  imports: [DatePipe, NgTemplateOutlet, RouterLink, DsBadgeComponent, EmptyStateComponent, ModalShellComponent, FleetSwitchComponent, PreviewDrawerComponent, VehicleFicheComponent, DocumentFicheComponent, InfiniteScrollSentinelComponent],
  templateUrl: './my-titulaires.component.html',
  styleUrl: './my-titulaires.component.scss',
})
export class MyTitulairesComponent implements OnInit {
  private readonly titulaireService = inject(PortalTitulaireService);
  private readonly vehicleService = inject(PortalVehicleService);
  private readonly dossierService = inject(PortalDossierService);
  private readonly fichierService = inject(PortalFichierService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly typeIcon = vehicleTypeIcon;
  protected readonly typeLabel = vehicleTypeLabel;
  protected readonly stateView = portalStateView;
  protected readonly statusViews = DOCUMENT_STATUS_VIEWS;
  protected readonly initials = titulaireInitials;
  protected readonly kindLabel = titulaireTypeLabel;

  protected readonly compact = signal(window.matchMedia(COMPACT_QUERY).matches);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly titulaires = signal<Titulaire[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly dossiers = signal<Dossier[]>([]);
  protected readonly fichiers = signal<Fichier[]>([]);
  protected readonly search = signal('');
  protected readonly selectedId = signal<number | null>(null);
  protected readonly sheetOpen = signal(false);
  /** The vehicle whose sheet is open in the drawer (over this screen, no navigation). */
  protected readonly drawerVehicleId = signal<number | null>(null);
  /** The document open in its own drawer — never together with the vehicle one. */
  protected readonly drawerFichierId = signal<number | null>(null);

  /** Searchable text per titulaire, built once when the data arrives — typing only runs the cheap word match over it. */
  private readonly searchIndex = computed(() => {
    const vehicles = this.vehicles();
    const dossiers = this.dossiers();
    const fichiers = this.fichiers();
    return new Map(this.titulaires().map((t) => [t.id, titulaireSearchFields(t, vehicles, dossiers, fichiers)] as const));
  });

  protected readonly filtered = computed(() => {
    const query = this.search();
    const index = this.searchIndex();
    return this.titulaires().filter((t) => matchesSearch(index.get(t.id) ?? [], query));
  });

  /** Progressive rendering (infinite scroll on the display side): search, filters and counts keep covering the whole list. */
  protected readonly shown = createWindowedList(this.filtered);

  protected readonly selected = computed(() => this.titulaires().find((t) => t.id === this.selectedId()) ?? null);
  protected readonly selectedVehicles = computed(() => {
    const t = this.selected();
    return t ? vehiclesOfTitulaire(t, this.vehicles()) : [];
  });
  protected readonly drawerVehicle = computed(() => this.vehicles().find((v) => v.id === this.drawerVehicleId()) ?? null);
  protected readonly drawerFichier = computed(() => this.fichiers().find((f) => f.id === this.drawerFichierId()) ?? null);
  protected readonly drawerDossiers = computed(() => this.dossiers().filter((d) => d.vehicleId === this.drawerVehicleId()));
  private readonly selectedVehicleIds = computed(() => new Set(this.selectedVehicles().map((v) => v.id)));
  protected readonly selectedDossiers = computed(() => dossiersOfVehicles(this.selectedVehicleIds(), this.dossiers()));
  protected readonly selectedPieces = computed(() => piecesOfVehicles(this.selectedVehicleIds(), this.fichiers()));

  constructor() {
    const query = window.matchMedia(COMPACT_QUERY);
    const onChange = (e: MediaQueryListEvent) => this.compact.set(e.matches);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
  }

  ngOnInit(): void {
    forkJoin({
      titulaires: this.titulaireService.list(),
      vehicles: this.vehicleService.list(),
      dossiers: this.dossierService.listAll().pipe(catchError(() => of([] as Dossier[]))),
      fichiers: this.fichierService.listAll().pipe(catchError(() => of([] as Fichier[]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ titulaires, vehicles, dossiers, fichiers }) => {
          this.titulaires.set(titulaires);
          this.vehicles.set(vehicles);
          this.dossiers.set(dossiers);
          this.fichiers.set(fichiers);
          if (!this.compact() && titulaires.length > 0) {
            this.selectedId.set(titulaires[0].id);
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

  protected select(titulaire: Titulaire): void {
    this.selectedId.set(titulaire.id);
    this.sheetOpen.set(this.compact());
  }

  protected closeSheet(): void {
    this.sheetOpen.set(false);
  }

  /** Phones: the titulaire's bottom sheet (z-index above the drawer) steps aside, and comes back when the drawer closes. */
  private reopenSheet = false;

  protected openVehicle(vehicle: Vehicle): void {
    this.openDrawer(() => this.drawerVehicleId.set(vehicle.id));
  }

  protected openPiece(fichierId: number): void {
    this.openDrawer(() => this.drawerFichierId.set(fichierId));
  }

  private openDrawer(show: () => void): void {
    this.reopenSheet = this.reopenSheet || this.sheetOpen();
    this.sheetOpen.set(false);
    this.drawerVehicleId.set(null);
    this.drawerFichierId.set(null);
    show();
  }

  protected closeDrawer(): void {
    this.drawerVehicleId.set(null);
    this.drawerFichierId.set(null);
    if (this.reopenSheet) {
      this.sheetOpen.set(true);
      this.reopenSheet = false;
    }
  }

  protected plates(titulaire: Titulaire): string[] {
    return vehiclesOfTitulaire(titulaire, this.vehicles())
      .map((v) => v.immatriculation)
      .filter((p): p is string => !!p);
  }

  protected vehicleTitle(vehicle: Vehicle): string {
    return `${vehicle.marque} ${vehicle.modele}`.trim();
  }

  protected countLabel(titulaire: Titulaire): string {
    const n = titulaire.vehiclesCount ?? 0;
    return `${n} véhicule${n > 1 ? 's' : ''}`;
  }
}
