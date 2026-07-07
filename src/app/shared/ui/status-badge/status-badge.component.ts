import { Component, computed, input } from '@angular/core';
import { NgClass } from '@angular/common';
import {
  DOSSIER_STATUS_LABELS,
  DOCUMENT_STATUS_LABELS,
  StatusBadgeKind,
} from '../../../core/config/route-data.types';
import { DossierStatus, DocumentStatus } from '../../../core/models/dossier/dossier.model';

@Component({
  selector: 'app-status-badge',
  imports: [NgClass],
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly kind = input<StatusBadgeKind>('generic');
  readonly label = input<string>();

  protected readonly display = computed(() => {
    const customLabel = this.label();
    if (customLabel) {
      return { label: customLabel, cssClass: 'status-neutral' };
    }

    const status = this.status();

    if (this.kind() === 'dossier') {
      return DOSSIER_STATUS_LABELS[status as DossierStatus] ?? {
        label: status,
        cssClass: 'status-neutral',
      };
    }

    if (this.kind() === 'document') {
      return DOCUMENT_STATUS_LABELS[status as DocumentStatus] ?? {
        label: status,
        cssClass: 'status-neutral',
      };
    }

    return { label: status, cssClass: 'status-neutral' };
  });
}
