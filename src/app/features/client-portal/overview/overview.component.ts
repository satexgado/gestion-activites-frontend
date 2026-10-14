import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Vehicle, VehicleEcheance } from '../../../core/models/vehicle/vehicle.model';
import { expiryStatus } from '../../../core/utils/expiry-status.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { timeAgo } from '../../../core/utils/time-ago.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { AgenceContact, PortalAgenceService } from '../data/portal-agence.service';
import { AverageDuration, PortalDossierService } from '../data/portal-dossier.service';
import { PortalPaymentService } from '../data/portal-payment.service';
import { PortalNewsItem, PortalSummary, PortalSummaryService } from '../data/portal-summary.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { estimateRemainingDays } from '../portal-estimate.util';
import { portalHeadline, portalStateView, stepProgress } from '../portal-status.util';
import { NEWS_VISIBLE, moreLabel, newsHeading, newsMeta, newsView, relativeDay } from '../portal-news.util';
import { kpiHints, overviewSummary } from '../portal-summary.util';

interface VehicleCard {
  vehicle: Vehicle;
  /** The dossier currently being handled for this vehicle (most recent first), if any. */
  current: Dossier | null;
  progress: ReturnType<typeof stepProgress>;
  remainingDays: number | null;
  /** Other démarches under way on the same vehicle (only the most recent is detailed on the card). */
  otherOngoing: number;
  finishedCount: number;
  echeances: { label: string; date: string; tone: ReturnType<typeof expiryStatus>['variant'] }[];
}

/**
 * "Vue d'ensemble" — the client's landing page: a one-line summary, one card per vehicle with the
 * démarche under way, and the agency's contact. Read-only: cards link to the dossier in "Mes dossiers".
 */
@Component({
  selector: 'app-portal-overview',
  imports: [RouterLink, DsBadgeComponent, EmptyStateComponent],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
})
export class OverviewComponent implements OnInit {
  private readonly dossierService = inject(PortalDossierService);
  private readonly summaryService = inject(PortalSummaryService);
  private readonly paymentService = inject(PortalPaymentService);
  private readonly vehicleService = inject(PortalVehicleService);
  private readonly agenceService = inject(PortalAgenceService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly overview = signal<PortalSummary | null>(null);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly agence = signal<AgenceContact | null>(null);
  private readonly averages = signal<AverageDuration[]>([]);

  protected readonly firstName = (this.authService.currentUser?.name ?? '').split(' ')[0];
  protected readonly timeAgo = timeAgo;
  protected readonly newsView = newsView;
  protected readonly newsMeta = (item: PortalNewsItem): string => newsMeta(item);
  protected readonly relativeDay = relativeDay;
  protected readonly stateView = portalStateView;
  protected readonly headline = portalHeadline;

  protected readonly summary = computed(() => {
    const kpis = this.overview()?.kpis;
    return kpis ? overviewSummary(kpis.enCours, kpis.total) : '';
  });
  /** Same amount format as elsewhere, with a regular no-break space (the default narrow one sticks the digits together in this font). */
  protected readonly formatFcfa = (value: number): string => formatFcfa(value).replace(/\u202f/g, '\u00a0');

  /** The four key figures under the greeting (computed by the server) — hidden while the client has no dossier at all. */
  protected readonly kpis = computed(() => {
    const kpis = this.overview()?.kpis;
    if (!kpis || kpis.total === 0) {
      return null;
    }
    const figures = { ...kpis, vehicules: this.vehicles().length };
    return { figures, hints: kpiHints(figures) };
  });

  // ---- "Depuis votre dernière visite" ----

  protected readonly news = computed(() => this.overview()?.news ?? null);
  protected readonly newsHeading = computed(() => {
    const news = this.news();
    return news ? newsHeading(news.since) : '';
  });
  protected readonly newsExpanded = signal(false);
  protected readonly newsItems = computed(() => {
    const items = this.news()?.items ?? [];
    return this.newsExpanded() ? items : items.slice(0, NEWS_VISIBLE);
  });
  protected readonly newsMore = computed(() => moreLabel((this.news()?.items.length ?? 0) - NEWS_VISIBLE));
  /** Payment whose receipt is being fetched — its button waits instead of firing twice. */
  protected readonly receiptBusy = signal<number | null>(null);

  protected openNews(item: PortalNewsItem): void {
    void this.router.navigate(['/portal/dossiers'], { queryParams: { dossier: item.dossierId } });
  }

  protected downloadReceipt(item: PortalNewsItem): void {
    if (item.paiementId === undefined || this.receiptBusy() !== null) {
      return;
    }
    this.receiptBusy.set(item.paiementId);
    this.paymentService.receipt(item.paiementId).subscribe({
      next: (blob) => {
        downloadBlob(blob, `recu-${item.dossierReference}-${item.paiementId}.pdf`);
        this.receiptBusy.set(null);
      },
      error: () => this.receiptBusy.set(null),
    });
  }
  protected readonly cards = computed<VehicleCard[]>(() => {
    const byVehicle = new Map((this.overview()?.vehicles ?? []).map((v) => [v.vehicleId, v]));
    return this.vehicles()
      .map((vehicle) => {
        const own = byVehicle.get(vehicle.id);
        const current = own?.current ?? null;
        const avg = current ? this.averages().find((a) => a.processTemplateId === current.processTemplateId)?.avgDays : undefined;
        return {
          vehicle,
          current,
          progress: current ? stepProgress(current) : null,
          remainingDays: current ? estimateRemainingDays(current, avg) : null,
          // Other démarches under way on the same vehicle (only the most recent is detailed on the card).
          otherOngoing: Math.max(0, (own?.ongoing ?? 0) - 1),
          finishedCount: own?.finished ?? 0,
          echeances: (vehicle.echeances ?? []).filter((e) => e.dateExpiration).map((e) => this.echeanceView(e)),
        };
      })
      // Vehicles with something happening first, then the others.
      .sort((a, b) => Number(!!b.current) - Number(!!a.current));
  });

  ngOnInit(): void {
    forkJoin({
      overview: this.summaryService.get(),
      vehicles: this.vehicleService.list(),
      averages: this.dossierService.averageDurations().pipe(catchError(() => of({ data: [] as AverageDuration[] }))),
    }).subscribe({
      next: ({ overview, vehicles, averages }) => {
        this.overview.set(overview);
        this.vehicles.set(vehicles);
        this.averages.set(averages.data);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
    this.agenceService.get().pipe(catchError(() => of(null))).subscribe((agence) => this.agence.set(agence));
  }

  protected vehicleTitle(vehicle: Vehicle): string {
    return `${vehicle.marque} ${vehicle.modele}`.trim();
  }

  protected progressPercent(card: VehicleCard): number {
    return card.progress ? Math.round((card.progress.index / card.progress.total) * 100) : 0;
  }

  protected whatsappUrl(number: string): string {
    return `https://wa.me/${number.replace(/\D/g, '')}`;
  }

  private echeanceView(echeance: VehicleEcheance): VehicleCard['echeances'][number] {
    const [year, month, day] = (echeance.dateExpiration as string).split('-');
    return {
      label: echeance.documentTypeLabel,
      date: `${day}/${month}/${year}`,
      tone: expiryStatus(echeance.dateExpiration).variant,
    };
  }
}
