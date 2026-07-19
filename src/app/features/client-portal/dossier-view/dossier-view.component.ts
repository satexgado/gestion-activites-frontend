import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EmptyStateComponent, FileUploadComponent, FileUploadValue, HelpTooltipComponent } from '../../../shared';
import { PortalDossierService } from '../data/portal-dossier.service';
import { PortalAgenceService, AgenceContact } from '../data/portal-agence.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Dossier, DossierDocument, DocumentStatus, DossierStatus } from '../../../core/models/dossier/dossier.model';
import { DOCUMENT_STATUS_LABELS } from '../../../core/config/route-data.types';
import { documentStatusVariant } from '../../../core/utils/status-variant.util';
import { portalStatusLabel, portalStatusVariant } from '../portal-status.util';
import { estimateRemainingDays } from '../portal-estimate.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { FacturationCardComponent } from '../../dossiers/detail/facturation-card/facturation-card.component';

@Component({
  selector: 'app-portal-dossier-view',
  imports: [
    FileUploadComponent,
    ReactiveFormsModule,
    DatePipe,
    RouterLink,
    DsCardComponent,
    DsBadgeComponent,
    EmptyStateComponent,
    HelpTooltipComponent,
    FacturationCardComponent,
  ],
  templateUrl: './dossier-view.component.html',
  styleUrl: './dossier-view.component.scss',
})
export class DossierViewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly portalDossierService = inject(PortalDossierService);
  private readonly portalAgenceService = inject(PortalAgenceService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly DocumentStatus = DocumentStatus;
  protected readonly DossierStatus = DossierStatus;
  protected readonly statusVariant = portalStatusVariant;
  protected readonly documentStatusVariant = documentStatusVariant;

  protected readonly dossier = signal<Dossier | null>(null);
  protected readonly loading = signal(true);
  protected readonly working = signal(false);

  protected readonly agence = signal<AgenceContact | null>(null);
  private readonly avgByTemplate = signal<Map<number, number>>(new Map());

  /** Widget "Estimation du délai restant" — null for terminal statuses. */
  protected readonly remainingDays = computed(() => {
    const dossier = this.dossier();
    return dossier ? estimateRemainingDays(dossier, this.avgByTemplate().get(dossier.processTemplateId)) : null;
  });

  /** WhatsApp deep link with the dossier reference pre-filled — null when not configured. */
  protected readonly whatsappHref = computed(() => {
    const number = this.agence()?.whatsapp?.replace(/\D/g, '');
    const dossier = this.dossier();
    if (!number || !dossier) {
      return null;
    }
    const text = encodeURIComponent(`Bonjour, je vous contacte au sujet de mon dossier ${dossier.reference}.`);
    return `https://wa.me/${number}?text=${text}`;
  });

  protected readonly fileControls = new Map<number, FormControl<FileUploadValue | null>>();

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.load(id);
    });
    this.portalAgenceService.get().subscribe((contact) => this.agence.set(contact));
    this.portalDossierService.averageDurations().subscribe((response) => {
      this.avgByTemplate.set(new Map(response.data.map((d) => [d.processTemplateId, d.avgDays])));
    });
  }

  protected statusLabel(status: DossierStatus): string {
    return portalStatusLabel(status);
  }

  protected documentStatusLabel(status: string): string {
    return DOCUMENT_STATUS_LABELS[status as keyof typeof DOCUMENT_STATUS_LABELS]?.label ?? status;
  }

  protected fileControlFor(documentId: number): FormControl<FileUploadValue | null> {
    return this.fileControls.get(documentId)!;
  }

  protected uploadDocument(doc: DossierDocument): void {
    const dossier = this.dossier();
    const value = this.fileControlFor(doc.id).value;
    if (!dossier || !value) {
      return;
    }
    this.working.set(true);
    this.portalDossierService.uploadDocument(dossier.id, doc.id, value.file).subscribe({
      next: () => {
        this.notifications.success('Document déposé.');
        this.load(dossier.id);
      },
      error: () => {
        this.working.set(false);
        this.notifications.error('Impossible de téléverser ce document.');
      },
    });
  }

  protected cancelDossier(): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    this.confirmDialog
      .confirm({
        title: 'Annuler la demande',
        message: 'Annuler cette demande ? Cette action est irréversible.',
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.working.set(true);
        this.portalDossierService.cancel(dossier.id).subscribe({
          next: () => {
            this.working.set(false);
            this.notifications.success('Demande annulée.');
            this.router.navigate(['/portal']);
          },
          error: (err) => {
            this.working.set(false);
            this.notifications.error(err?.error?.message ?? 'Impossible d\'annuler cette demande.');
          },
        });
      });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.portalDossierService.get(id).subscribe({
      next: (dossier) => {
        this.dossier.set(dossier);
        this.loading.set(false);
        this.working.set(false);
        this.setupFileControls(dossier.documents);
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Impossible de charger ce dossier.');
      },
    });
  }

  private setupFileControls(documents: DossierDocument[]): void {
    this.fileControls.clear();
    documents.forEach((doc) => this.fileControls.set(doc.id, new FormControl<FileUploadValue | null>(null)));
  }
}
