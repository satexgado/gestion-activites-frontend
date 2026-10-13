import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { fileIcon } from '../../../core/utils/file-icon.util';
import { formatBytes } from '../../../core/utils/file-size.util';
import { matchesSearch } from '../../../core/utils/normalize-for-search.util';
import { DsBadgeComponent, DsBadgeVariant } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { InfiniteScrollSentinelComponent } from '../../../shared/ui/infinite-scroll-sentinel/infinite-scroll-sentinel.component';
import { createWindowedList } from '../../../core/utils/windowed-list.util';
import { PortalDossierService } from '../data/portal-dossier.service';
import { PortalFichierService } from '../data/portal-fichier.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { DocumentFicheComponent } from '../document-fiche/document-fiche.component';
import { sortedByFilterLabel, vehicleFilterLabel } from '../portal-vehicles.util';
import { DOCUMENT_STATUS_VIEWS, DocumentStatus, earliestExpiry, expiryView, worstStatus } from './portal-documents.util';

const COMPACT_QUERY = '(max-width: 900px)';

interface DocRow {
  fichier: Fichier;
  /** Document types this file serves (carte grise, CNI…), from where it is used. */
  types: string[];
  /** Third-party titulaires of the vehicles this file is used for. */
  titulaires: string[];
  vehicleIds: number[];
  /** Plate, make and model of those vehicles + references of the dossiers it serves — searchable, not displayed. */
  related: string[];
  /** The most worrying status among the places the file is used (null when it serves nothing). */
  status: DocumentStatus | null;
  /** The earliest expiry date among those usages, ready to display. */
  expiry: { label: string; variant: DsBadgeVariant } | null;
}

/**
 * "Documents" — the client's file library, read-only: search, filter by vehicle and by type of
 * document, preview, and where each file is used.
 */
@Component({
  selector: 'app-portal-documents',
  imports: [DatePipe, DsBadgeComponent, EmptyStateComponent, ModalShellComponent, DocumentFicheComponent, InfiniteScrollSentinelComponent],
  templateUrl: './portal-documents.component.html',
  styleUrl: './portal-documents.component.scss',
})
export class PortalDocumentsComponent implements OnInit {
  private readonly fichierService = inject(PortalFichierService);
  private readonly dossierService = inject(PortalDossierService);
  private readonly vehicleService = inject(PortalVehicleService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formatBytes = formatBytes;
  protected statusView(status: DocumentStatus): { label: string; variant: DsBadgeVariant } {
    return DOCUMENT_STATUS_VIEWS[status];
  }
  protected readonly fileIcon = fileIcon;

  protected readonly compact = signal(window.matchMedia(COMPACT_QUERY).matches);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly fichiers = signal<Fichier[]>([]);
  protected readonly dossiers = signal<Dossier[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);

  protected readonly search = signal('');
  protected readonly vehicleId = signal<number | null>(null);
  protected readonly type = signal<string | null>(null);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly sheetOpen = signal(false);

  private readonly rows = computed<DocRow[]>(() => {
    const dossiersById = new Map(this.dossiers().map((d) => [d.id, d]));
    const vehiclesById = new Map(this.vehicles().map((v) => [v.id, v]));
    return this.fichiers().map((fichier) => {
      const usages = fichier.usages ?? [];
      const vehicleIds = usages
        .map((u) => u.vehicleId ?? (u.dossierId ? dossiersById.get(u.dossierId)?.vehicleId : undefined))
        .filter((id): id is number => id !== undefined);
      return {
        fichier,
        types: [...new Set(usages.map((u) => u.documentTypeLabel).filter((l): l is string => !!l))],
        titulaires: [...new Set(usages.map((u) => u.titulaireLabel).filter((l): l is string => !!l))],
        vehicleIds: [...new Set(vehicleIds)],
        related: [
          ...[...new Set(vehicleIds)].flatMap((id) => {
            const v = vehiclesById.get(id);
            return v ? [v.immatriculation, v.marque, v.modele] : [];
          }),
          ...usages.map((u) => u.dossierReference),
        ].filter((x): x is string => !!x),
        status: worstStatus(usages),
        expiry: (() => {
          const date = earliestExpiry(usages);
          return date ? expiryView(date) : null;
        })(),
      };
    });
  });

  protected readonly typeChips = computed(() => {
    const counts = new Map<string, number>();
    this.rows().forEach((r) => r.types.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(([label, count]) => ({ label, count }));
  });

  protected readonly filtered = computed(() => {
    return this.rows().filter(
      (r) =>
        (this.vehicleId() === null || r.vehicleIds.includes(this.vehicleId()!)) &&
        (this.type() === null || r.types.includes(this.type()!)) &&
        matchesSearch([r.fichier.nomOriginal, ...r.types, ...r.titulaires, ...r.related], this.search())
    );
  });

  /** Progressive rendering (infinite scroll on the display side): search, filters and counts keep covering the whole list. */
  protected readonly shown = createWindowedList(this.filtered);

  protected readonly filtersOpen = signal(false);
  /** Vehicle and type — the two filters inside the "Filtres" dropdown (the search stays on the bar). */
  protected readonly activeFilterCount = computed(() => (this.vehicleId() !== null ? 1 : 0) + (this.type() !== null ? 1 : 0));
  protected readonly filtering = computed(() => this.search().trim() !== '' || this.vehicleId() !== null || this.type() !== null);

  protected readonly selected = computed(() => this.rows().find((r) => r.fichier.id === this.selectedId()) ?? null);

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  constructor() {
    const query = window.matchMedia(COMPACT_QUERY);
    const onChange = (e: MediaQueryListEvent) => this.compact.set(e.matches);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
  }

  ngOnInit(): void {
    forkJoin({
      fichiers: this.fichierService.listAll(),
      dossiers: this.dossierService.listAll().pipe(catchError(() => of([] as Dossier[]))),
      vehicles: this.vehicleService.list().pipe(catchError(() => of([] as Vehicle[]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ fichiers, dossiers, vehicles }) => {
          this.fichiers.set(fichiers);
          this.dossiers.set(dossiers);
          this.vehicles.set(sortedByFilterLabel(vehicles));
          this.loading.set(false);
          if (!this.compact() && fichiers.length > 0) {
            this.selectedId.set(fichiers[0].id);
          }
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

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((v) => !v);
  }

  protected onVehicleChange(value: string): void {
    this.vehicleId.set(value ? Number(value) : null);
  }

  protected onTypeChange(value: string): void {
    this.type.set(value || null);
  }

  protected clearFilters(): void {
    this.vehicleId.set(null);
    this.type.set(null);
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (this.filtersOpen() && target instanceof Node && !this.filtersRef?.nativeElement.contains(target)) {
      this.filtersOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.filtersOpen.set(false);
  }

  protected resetFilters(searchInput: HTMLInputElement): void {
    searchInput.value = '';
    this.search.set('');
    this.vehicleId.set(null);
    this.type.set(null);
  }

  protected select(row: DocRow): void {
    this.selectedId.set(row.fichier.id);
    this.sheetOpen.set(this.compact());
  }

  protected closeSheet(): void {
    this.sheetOpen.set(false);
  }

  protected readonly vehicleLabel = vehicleFilterLabel;

  protected typeLabel(row: DocRow): string {
    return row.types.length > 0 ? row.types.join(', ') : 'Document';
  }
}
