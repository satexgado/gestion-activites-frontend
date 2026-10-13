import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { PreviewDrawerComponent } from '../../../shared/ui/preview-drawer/preview-drawer.component';
import { FichierInlinePreviewComponent } from '../../../shared/ui/fichier-inline-preview/fichier-inline-preview.component';
import { Dossier, DossierDocument, DocumentStatus } from '../../../core/models/dossier/dossier.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { buildProcessSteps } from '../../../core/utils/dossier-process-steps.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { timeAgo } from '../../../core/utils/time-ago.util';
import { PortalFichierService } from '../data/portal-fichier.service';
import { AgenceContact } from '../data/portal-agence.service';
import { estimateRemainingDays } from '../portal-estimate.util';
import { portalHeadline, portalStateView } from '../portal-status.util';

/**
 * Read-only detail of one dossier for the client: progress, pieces (with a preview), amounts and the
 * agency's contact. Shared by the "Mes dossiers" master-detail panel and its phone bottom sheet.
 */
@Component({
  selector: 'app-portal-dossier-detail',
  imports: [DatePipe, DsBadgeComponent, PreviewDrawerComponent, FichierInlinePreviewComponent],
  providers: [DatePipe],
  templateUrl: './portal-dossier-detail.component.html',
  styleUrl: './portal-dossier-detail.component.scss',
})
export class PortalDossierDetailComponent {
  private readonly datePipe = inject(DatePipe);
  private readonly portalFichierService = inject(PortalFichierService);

  readonly dossier = input.required<Dossier>();
  readonly agence = input<AgenceContact | null>(null);
  /** The client's library — pieces are matched to their file by id to be previewed. */
  readonly fichiers = input<Fichier[]>([]);
  /** Average duration (days) of the same démarche, for the "≈ N jours restants" hint. */
  readonly avgDays = input<number | undefined>(undefined);

  protected readonly formatFcfa = formatFcfa;
  protected readonly timeAgo = timeAgo;
  protected readonly blobSource = (id: number) => this.portalFichierService.fetchBlob(id);

  protected readonly state = computed(() => portalStateView(this.dossier()));
  protected readonly headline = computed(() => portalHeadline(this.dossier()));
  protected readonly remainingDays = computed(() => estimateRemainingDays(this.dossier(), this.avgDays()));
  protected readonly steps = computed(() => buildProcessSteps(this.dossier(), this.datePipe));
  protected readonly hasAmounts = computed(() => this.dossier().prix !== null);

  protected readonly previewed = signal<Fichier | null>(null);

  protected pieceCaption(doc: DossierDocument): { text: string; tone: 'neutral' | 'info' | 'success' | 'danger' } {
    switch (doc.statut) {
      case DocumentStatus.Valide:
        return { text: 'Reçue et validée', tone: 'success' };
      case DocumentStatus.EnAttente:
        return { text: 'Reçue, en vérification', tone: 'info' };
      case DocumentStatus.Rejete:
        return { text: doc.commentaire ? `Refusée — ${doc.commentaire}` : 'Refusée', tone: 'danger' };
      default:
        return { text: 'Non reçue', tone: 'neutral' };
    }
  }

  protected fichierFor(doc: DossierDocument): Fichier | null {
    return doc.fichierId ? (this.fichiers().find((f) => f.id === doc.fichierId) ?? null) : null;
  }

  protected openPreview(fichier: Fichier): void {
    this.previewed.set(fichier);
  }
}
