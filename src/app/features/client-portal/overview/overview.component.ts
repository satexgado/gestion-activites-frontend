import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { Vehicle, VehicleEcheance } from '../../../core/models/vehicle/vehicle.model';
import { expiryStatus } from '../../../core/utils/expiry-status.util';
import { timeAgo } from '../../../core/utils/time-ago.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { AgenceContact, PortalAgenceService } from '../data/portal-agence.service';
import { AverageDuration, PortalDossierService } from '../data/portal-dossier.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { estimateRemainingDays } from '../portal-estimate.util';
import { portalHeadline, portalStateView, stepProgress } from '../portal-status.util';
import { isOngoing, overviewSummary } from '../portal-summary.util';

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
  private readonly vehicleService = inject(PortalVehicleService);
  private readonly agenceService = inject(PortalAgenceService);
  private readonly authService = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly dossiers = signal<Dossier[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly agence = signal<AgenceContact | null>(null);
  private readonly averages = signal<AverageDuration[]>([]);

  protected readonly firstName = (this.authService.currentUser?.name ?? '').split(' ')[0];
  protected readonly timeAgo = timeAgo;
  protected readonly stateView = portalStateView;
  protected readonly headline = portalHeadline;

  protected readonly summary = computed(() => overviewSummary(this.dossiers()));

  protected readonly cards = computed<VehicleCard[]>(() => {
    const dossiers = this.dossiers();
    return this.vehicles()
      .map((vehicle) => {
        const own = dossiers.filter((d) => d.vehicleId === vehicle.id);
        const current = own.find(isOngoing) ?? null;
        const avg = current ? this.averages().find((a) => a.processTemplateId === current.processTemplateId)?.avgDays : undefined;
        return {
          vehicle,
          current,
          progress: current ? stepProgress(current) : null,
          remainingDays: current ? estimateRemainingDays(current, avg) : null,
          otherOngoing: Math.max(0, own.filter(isOngoing).length - 1),
          finishedCount: own.filter((d) => d.clientState === 'termine').length,
          echeances: (vehicle.echeances ?? []).filter((e) => e.dateExpiration).map((e) => this.echeanceView(e)),
        };
      })
      // Vehicles with something happening first, then the others.
      .sort((a, b) => Number(!!b.current) - Number(!!a.current));
  });

  ngOnInit(): void {
    forkJoin({
      dossiers: this.dossierService.list({ per_page: 100 }),
      vehicles: this.vehicleService.list(),
      averages: this.dossierService.averageDurations().pipe(catchError(() => of({ data: [] as AverageDuration[] }))),
    }).subscribe({
      next: ({ dossiers, vehicles, averages }) => {
        this.dossiers.set(dossiers.data);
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
