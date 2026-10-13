import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Fichier, FichierUsage } from '../../../core/models/fichier/fichier.model';
import { formatBytes } from '../../../core/utils/file-size.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { FichierInlinePreviewComponent } from '../../../shared/ui/fichier-inline-preview/fichier-inline-preview.component';
import { PortalFichierService } from '../data/portal-fichier.service';
import { DOCUMENT_STATUS_VIEWS, DocumentStatus, earliestExpiry, expiryView, worstStatus } from '../documents/portal-documents.util';

/**
 * Read-only sheet of one document of the client portal — type, file facts, status and expiry badges, the file
 * preview (image / PDF, download) and where it is used. Shared by "Documents" (right pane / bottom sheet) and
 * "Mes titulaires" (drawer), so both show exactly the same thing.
 */
@Component({
  selector: 'app-portal-document-fiche',
  imports: [DatePipe, RouterLink, DsBadgeComponent, FichierInlinePreviewComponent],
  templateUrl: './document-fiche.component.html',
  styleUrl: './document-fiche.component.scss',
})
export class DocumentFicheComponent {
  private readonly fichierService = inject(PortalFichierService);

  readonly fichier = input.required<Fichier>();

  protected readonly formatBytes = formatBytes;
  protected readonly blobSource = (id: number) => this.fichierService.fetchBlob(id);

  private readonly usages = computed(() => this.fichier().usages ?? []);
  /** Document types this file serves (carte grise, CNI…), from where it is used. */
  protected readonly typeLabel = computed(() => {
    const types = [...new Set(this.usages().map((u) => u.documentTypeLabel).filter((l): l is string => !!l))];
    return types.length > 0 ? types.join(', ') : 'Document';
  });
  /** The most worrying status among the places the file is used (null when it serves nothing). */
  protected readonly status = computed(() => worstStatus(this.usages()));
  /** The earliest expiry date among those usages, ready to display. */
  protected readonly expiry = computed(() => {
    const date = earliestExpiry(this.usages());
    return date ? expiryView(date) : null;
  });

  protected statusView(status: DocumentStatus) {
    return DOCUMENT_STATUS_VIEWS[status];
  }

  /** One short line per place the file is used: a dossier's piece or a vehicle's échéance. */
  protected usageLabel(usage: FichierUsage): string {
    if (usage.dossierReference) {
      return `${usage.documentTypeLabel ?? 'Pièce'} — dossier ${usage.dossierReference}`;
    }
    return `${usage.documentTypeLabel ?? 'Document'} — ${usage.vehiclePlate ?? usage.vehicleLabel ?? 'véhicule'}`;
  }
}
