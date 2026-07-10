import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { PortalDossierService } from '../data/portal-dossier.service';
import { AuthService } from '../../../core/services/auth.service';
import { Dossier, DossierStatus } from '../../../core/models/dossier/dossier.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent, DsBadgeVariant } from '../../../design-system/ui/ds-badge/ds-badge.component';

/** Client-facing status vocabulary — deliberately simpler than the internal DOSSIER_STATUS_LABELS (no "attente admin" jargon). */
const PORTAL_STATUS_META: Record<DossierStatus, { label: string; variant: DsBadgeVariant }> = {
  [DossierStatus.Brouillon]: { label: 'Brouillon', variant: 'neutral' },
  [DossierStatus.EnCours]: { label: 'En cours', variant: 'info' },
  [DossierStatus.EnAttenteClient]: { label: 'Action requise', variant: 'warning' },
  [DossierStatus.EnAttenteAdmin]: { label: 'En cours', variant: 'info' },
  [DossierStatus.Finalise]: { label: 'Finalisé', variant: 'success' },
  [DossierStatus.Annule]: { label: 'Annulé', variant: 'danger' },
  [DossierStatus.Rejete]: { label: 'Rejetée', variant: 'danger' },
};

interface PortalDossierRow extends Dossier {
  processLabel: string;
  vehicleLabel: string;
  stepIndex: number;
  stepTotal: number;
  message: string;
  messageIcon: string;
  needsUpload: boolean;
}

/**
 * Client-role users only hold PortalRead/PortalUpload — they can't call
 * /api/vehicles, /api/process-templates or /api/document-types themselves
 * (403). So unlike the back-office screens, this enriches rows purely from
 * the vehicle/processTemplate/documentTypeLabel the portal endpoint already
 * eager-loads and embeds (see PortalDossierController, DossierResource) —
 * no separate lookups, no forkJoin race to worry about either.
 */
@Component({
  selector: 'app-my-dossiers',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsBadgeComponent],
  templateUrl: './my-dossiers.component.html',
  styleUrl: './my-dossiers.component.scss',
})
export class MyDossiersComponent implements OnInit {
  private readonly portalDossierService = inject(PortalDossierService);
  private readonly authService = inject(AuthService);

  protected readonly rows = signal<PortalDossierRow[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(true);

  protected readonly firstName = (this.authService.currentUser?.name ?? '').split(' ')[0];
  protected readonly statusMeta = PORTAL_STATUS_META;

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.portalDossierService.list({ per_page: 20 }).subscribe({
      next: (response) => {
        this.rows.set(response.data.map((dossier) => this.enrichRow(dossier)));
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private enrichRow(dossier: Dossier): PortalDossierRow {
    const steps = dossier.processTemplate?.etapes ?? [];
    const stepIndex = Math.max(0, steps.findIndex((s) => s.code === dossier.etapeCourante));
    const currentStepLabel = steps[stepIndex]?.label ?? dossier.etapeCourante;

    const missingDocs = dossier.documents.filter((d) => d.statut === 'manquant' || d.statut === 'rejete');
    const needsUpload = dossier.statut === DossierStatus.EnAttenteClient && missingDocs.length > 0;

    let message: string;
    let messageIcon: string;

    if (dossier.statut === DossierStatus.Finalise) {
      const closedDate = dossier.dateCloture ? new Date(dossier.dateCloture).toLocaleDateString('fr-FR') : '';
      message = `Dossier finalisé${closedDate ? ' le ' + closedDate : ''}.`;
      messageIcon = 'fas fa-check-circle';
    } else if (dossier.statut === DossierStatus.Annule) {
      message = 'Ce dossier a été annulé.';
      messageIcon = 'fas fa-info-circle';
    } else if (dossier.statut === DossierStatus.Rejete) {
      const rejetEvent = [...dossier.historique].reverse().find((e) => e.type === 'rejet');
      message = rejetEvent?.libelle ?? 'Cette demande a été rejetée.';
      messageIcon = 'fas fa-times-circle';
    } else if (needsUpload) {
      const labels = missingDocs.map((d) => d.documentTypeLabel ?? 'document').join(', ');
      message = `Merci de téléverser : ${labels}.`;
      messageIcon = 'fas fa-file-upload';
    } else {
      message = `Étape en cours : ${currentStepLabel} — aucune action de votre part.`;
      messageIcon = 'fas fa-info-circle';
    }

    const vehicle = dossier.vehicle;

    return {
      ...dossier,
      processLabel: dossier.processTemplate?.label ?? 'Dossier',
      vehicleLabel: vehicle ? `${vehicle.marque} ${vehicle.modele}${vehicle.immatriculation ? ' · ' + vehicle.immatriculation : ''}` : '',
      stepIndex,
      stepTotal: steps.length,
      message,
      messageIcon,
      needsUpload,
    };
  }
}
