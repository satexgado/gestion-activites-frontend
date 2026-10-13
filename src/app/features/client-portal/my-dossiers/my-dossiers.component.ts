import { Component, DestroyRef, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription, catchError, debounceTime, distinctUntilChanged, forkJoin, of, switchMap, tap } from 'rxjs';
import { ClientDossierState, Dossier, DossierStatus } from '../../../core/models/dossier/dossier.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { timeAgo } from '../../../core/utils/time-ago.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { InfiniteScrollSentinelComponent } from '../../../shared/ui/infinite-scroll-sentinel/infinite-scroll-sentinel.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { PortalDossierDetailComponent } from '../dossier-detail/portal-dossier-detail.component';
import { AgenceContact, PortalAgenceService } from '../data/portal-agence.service';
import { AverageDuration, PortalDossierCounts, PortalDossierService } from '../data/portal-dossier.service';
import { PortalFichierService } from '../data/portal-fichier.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { sortedByFilterLabel, vehicleFilterLabel } from '../portal-vehicles.util';
import { PORTAL_STATE_CHIPS, portalHeadline, portalStateView, stepProgress } from '../portal-status.util';

/** Same breakpoint as the portal shell's phone layout — below it the detail opens in a bottom sheet. */
const COMPACT_QUERY = '(max-width: 900px)';
/** Dossiers fetched per request; the next page is requested as the end of the list scrolls into view. */
const PER_PAGE = 20;

const EMPTY_COUNTS: PortalDossierCounts = { tous: 0, en_cours: 0, termine: 0, annule: 0 };

/**
 * "Mes dossiers" — read-only master-detail: search, vehicle and state filters, sort, and the selected
 * dossier's progress / pieces / amounts on the right (a bottom sheet on phones). `?dossier=ID` opens one
 * directly (notifications, the overview's cards).
 */
@Component({
  selector: 'app-my-dossiers',
  imports: [DsBadgeComponent, EmptyStateComponent, InfiniteScrollSentinelComponent, ModalShellComponent, PortalDossierDetailComponent],
  templateUrl: './my-dossiers.component.html',
  styleUrl: './my-dossiers.component.scss',
})
export class MyDossiersComponent implements OnInit {
  private readonly dossierService = inject(PortalDossierService);
  private readonly vehicleService = inject(PortalVehicleService);
  private readonly fichierService = inject(PortalFichierService);
  private readonly agenceService = inject(PortalAgenceService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly chips = PORTAL_STATE_CHIPS;
  protected readonly timeAgo = timeAgo;
  protected readonly stateView = portalStateView;
  protected readonly headline = portalHeadline;
  protected readonly stepProgress = stepProgress;

  protected readonly compact = signal(window.matchMedia(COMPACT_QUERY).matches);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  /** Infinite scroll: more pages exist / the next one is loading / it failed (shows "Réessayer"). */
  protected readonly hasMore = signal(false);
  protected readonly loadingMore = signal(false);
  protected readonly loadMoreFailed = signal(false);
  private page = 1;
  private moreSub?: Subscription;
  protected readonly dossiers = signal<Dossier[]>([]);
  protected readonly counts = signal<PortalDossierCounts>(EMPTY_COUNTS);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly fichiers = signal<Fichier[]>([]);
  protected readonly agence = signal<AgenceContact | null>(null);
  private readonly averages = signal<AverageDuration[]>([]);

  protected readonly search = signal('');
  protected readonly vehicleId = signal<number | null>(null);
  protected readonly state = signal<ClientDossierState | ''>('');
  protected readonly order = signal<'recent' | 'ancien'>('recent');

  protected readonly selectedId = signal<number | null>(null);
  /** The selected dossier when it isn't on the current list (deep link to a filtered-out one). */
  private readonly extra = signal<Dossier | null>(null);
  protected readonly sheetOpen = signal(false);

  protected readonly selected = computed(
    () => this.dossiers().find((d) => d.id === this.selectedId()) ?? (this.extra()?.id === this.selectedId() ? this.extra() : null)
  );
  protected readonly selectedAvg = computed(() => {
    const dossier = this.selected();
    return dossier ? this.averages().find((a) => a.processTemplateId === dossier.processTemplateId)?.avgDays : undefined;
  });
  protected readonly filtersOpen = signal(false);
  /** Vehicle and state — the two filters inside the "Filtres" dropdown (search and sort stay on the bar). */
  protected readonly activeFilterCount = computed(() => (this.vehicleId() !== null ? 1 : 0) + (this.state() !== '' ? 1 : 0));
  protected readonly filtering = computed(() => this.search().trim() !== '' || this.vehicleId() !== null || this.state() !== '');

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  private readonly reload$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  constructor() {
    const query = window.matchMedia(COMPACT_QUERY);
    const onChange = (e: MediaQueryListEvent) => this.compact.set(e.matches);
    query.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
  }

  ngOnInit(): void {
    this.reload$
      .pipe(
        tap(() => {
          // A new search / filter / sort starts over from the first page.
          this.moreSub?.unsubscribe();
          this.loadingMore.set(false);
          this.loadMoreFailed.set(false);
          this.loading.set(true);
        }),
        switchMap(() => this.dossierService.list(this.pageFilter(1)).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((page) => {
        this.loading.set(false);
        this.failed.set(page === null);
        if (!page) {
          return;
        }
        this.page = 1;
        this.hasMore.set(page.meta.current_page < page.meta.last_page);
        this.dossiers.set(page.data);
        this.counts.set(page.meta.counts ?? EMPTY_COUNTS);
        this.ensureSelection();
      });

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.search.set(value);
        this.reload$.next();
      });

    forkJoin({
      vehicles: this.vehicleService.list().pipe(catchError(() => of([] as Vehicle[]))),
      fichiers: this.fichierService.listAll().pipe(catchError(() => of([] as Fichier[]))),
      averages: this.dossierService.averageDurations().pipe(catchError(() => of({ data: [] as AverageDuration[] }))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ vehicles, fichiers, averages }) => {
        this.vehicles.set(sortedByFilterLabel(vehicles));
        this.fichiers.set(fichiers);
        this.averages.set(averages.data);
      });
    this.agenceService.get().pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef)).subscribe((a) => this.agence.set(a));

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = Number(params.get('dossier'));
      if (id && id !== this.selectedId()) {
        this.selectedId.set(id);
        this.sheetOpen.set(this.compact());
        if (!this.dossiers().some((d) => d.id === id)) {
          this.dossierService.get(id).pipe(catchError(() => of(null))).subscribe((d) => this.extra.set(d));
        }
      }
    });

    this.reload$.next();
  }

  private pageFilter(page: number) {
    return {
      per_page: PER_PAGE,
      page,
      search: this.search().trim() || undefined,
      vehicle_id: this.vehicleId() ?? undefined,
      state: this.state() || undefined,
      order: this.order(),
    };
  }

  /** Called by the end-of-list sentinel (and by "Réessayer"): appends the next page, skipping rows already shown. */
  protected loadMore(): void {
    if (!this.hasMore() || this.loadingMore() || this.loading()) {
      return;
    }
    this.loadingMore.set(true);
    this.loadMoreFailed.set(false);
    this.moreSub = this.dossierService.list(this.pageFilter(this.page + 1)).subscribe({
      next: (page) => {
        this.page = page.meta.current_page;
        this.hasMore.set(page.meta.current_page < page.meta.last_page);
        const known = new Set(this.dossiers().map((d) => d.id));
        this.dossiers.update((list) => [...list, ...page.data.filter((d) => !known.has(d.id))]);
        this.loadingMore.set(false);
      },
      error: () => {
        this.loadingMore.set(false);
        this.loadMoreFailed.set(true);
      },
    });
  }

  protected onSearch(value: string): void {
    this.search$.next(value);
  }

  protected clearSearch(input: HTMLInputElement): void {
    input.value = '';
    this.search$.next('');
  }

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((v) => !v);
  }

  protected onVehicleChange(value: string): void {
    this.vehicleId.set(value ? Number(value) : null);
    this.reload$.next();
  }

  protected onStateChange(value: string): void {
    this.state.set(value as ClientDossierState | '');
    this.reload$.next();
  }

  protected clearFilters(): void {
    this.vehicleId.set(null);
    this.state.set('');
    this.reload$.next();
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

  protected setOrder(value: string): void {
    this.order.set(value === 'ancien' ? 'ancien' : 'recent');
    this.reload$.next();
  }

  protected resetFilters(searchInput: HTMLInputElement): void {
    searchInput.value = '';
    this.search.set('');
    this.vehicleId.set(null);
    this.state.set('');
    this.reload$.next();
  }

  protected chipCount(value: ClientDossierState | ''): number {
    return value === '' ? this.counts().tous : this.counts()[value];
  }

  protected select(dossier: Dossier): void {
    this.selectedId.set(dossier.id);
    this.sheetOpen.set(this.compact());
    this.router.navigate([], { queryParams: { dossier: dossier.id }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected closeSheet(): void {
    this.sheetOpen.set(false);
  }

  protected readonly vehicleLabel = vehicleFilterLabel;

  /** One cell per étape of the démarche, filled up to (and including) the current one. */
  protected segments(dossier: Dossier): boolean[] {
    const p = stepProgress(dossier);
    return p ? Array.from({ length: p.total }, (_, i) => i < p.index) : [];
  }

  /** Under "Avancement": the current étape, or the closing date once the dossier is over. */
  protected progressLabel(dossier: Dossier): string {
    const closed = this.shortDate(dossier.dateCloture ?? dossier.updatedAt);
    switch (dossier.statut) {
      case DossierStatus.Finalise:
        return `Terminé le ${closed}`;
      case DossierStatus.Annule:
        return `Annulé le ${closed}`;
      case DossierStatus.Rejete:
        return `Rejeté le ${closed}`;
      default:
        return stepProgress(dossier)?.label ?? '—';
    }
  }

  /** dd/MM/yyyy — explicit, the app-wide DatePipe locale isn't French. */
  protected shortDate(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  /** On wide screens the panel always shows something: keep the current selection or fall back to the first row. */
  private ensureSelection(): void {
    if (this.compact()) {
      return;
    }
    const list = this.dossiers();
    if (list.length > 0 && !list.some((d) => d.id === this.selectedId()) && this.extra()?.id !== this.selectedId()) {
      this.selectedId.set(list[0].id);
    }
  }
}
