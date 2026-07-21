import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PortalDossierService } from '../data/portal-dossier.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Dossier, DossierDocument, DossierStatus } from '../../../core/models/dossier/dossier.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { formatFcfa } from '../../../core/utils/currency.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

interface OverviewDossierRow extends Dossier {
  needsUpload: boolean;
  missingDocs: DossierDocument[];
  processLabel: string;
  vehicleLabel: string;
}

interface RenewalReminder {
  dossierId: number;
  docLabel: string;
  dateExpiration: string;
  vehicleId: number;
  processTemplateId: number;
  processLabel: string;
  vehicleLabel: string;
}

/**
 * Landing screen of the redesigned Portail client — "Vue d'ensemble". Owns the
 * dashboard widgets (action requise / renouvellement / total dû) that used to
 * live at the top of "Mes dossiers" (see my-dossiers.component.ts); moved here
 * verbatim, not recomputed differently, plus a KPI stat-card row on top.
 */
@Component({
  selector: 'app-portal-overview',
  imports: [RouterLink, DatePipe, DsCardComponent],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
})
export class OverviewComponent implements OnInit {
  private readonly portalDossierService = inject(PortalDossierService);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly rows = signal<OverviewDossierRow[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(true);

  protected readonly firstName = (this.authService.currentUser?.name ?? '').split(' ')[0];
  protected readonly formatFcfa = formatFcfa;

  /** Widget "Action requise" — every dossier waiting on a client upload, with its missing docs. */
  protected readonly actionRequired = computed(() => this.rows().filter((row) => row.needsUpload));

  /** Widget "Récapitulatif de paiement" — outstanding balance across all fetched dossiers. */
  protected readonly totalDue = computed(() => this.rows().reduce((sum, row) => sum + (row.resteDue ?? 0), 0));

  /** Widget "Rappel de renouvellement" — validated docs of finalized dossiers expiring within 60 days. */
  protected readonly renewals = computed<RenewalReminder[]>(() => {
    const horizon = new Date();
    horizon.setDate(horizon.getDate() + 60);
    const horizonIso = horizon.toISOString().slice(0, 10);

    return this.rows()
      .filter((row) => row.statut === DossierStatus.Finalise)
      .flatMap((row) =>
        row.documents
          .filter((doc) => doc.statut === 'valide' && doc.dateExpiration && doc.dateExpiration <= horizonIso)
          .map((doc) => ({
            dossierId: row.id,
            docLabel: doc.documentTypeLabel ?? 'Document',
            dateExpiration: doc.dateExpiration!,
            vehicleId: row.vehicleId,
            processTemplateId: row.processTemplateId,
            processLabel: row.processLabel,
            vehicleLabel: row.vehicleLabel,
          }))
      );
  });

  ngOnInit(): void {
    this.loading.set(true);
    this.portalDossierService.list({ per_page: 20 }).subscribe({
      next: (response) => {
        this.rows.set(response.data.map((dossier) => this.enrichRow(dossier)));
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Impossible de charger le résumé de vos dossiers.');
      },
    });
  }

  protected renewRequest(renewal: RenewalReminder): void {
    this.router.navigate(['/portal/demande'], {
      queryParams: { vehicleId: renewal.vehicleId, processTemplateId: renewal.processTemplateId },
    });
  }

  private enrichRow(dossier: Dossier): OverviewDossierRow {
    const missingDocs = dossier.documents.filter((d) => d.statut === 'manquant' || d.statut === 'rejete');
    const needsUpload = dossier.statut === DossierStatus.EnAttenteClient && missingDocs.length > 0;
    const vehicle = dossier.vehicle;

    return {
      ...dossier,
      needsUpload,
      missingDocs,
      processLabel: dossier.processTemplate?.label ?? 'Dossier',
      vehicleLabel: vehicle ? `${vehicle.marque} ${vehicle.modele}${vehicle.immatriculation ? ' · ' + vehicle.immatriculation : ''}` : '',
    };
  }
}
