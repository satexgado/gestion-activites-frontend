import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FileUploadComponent, FileUploadValue } from '../../../shared';
import { PortalDossierService } from '../data/portal-dossier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Dossier, DossierDocument, DocumentStatus } from '../../../core/models/dossier/dossier.model';
import { DOSSIER_STATUS_LABELS, DOCUMENT_STATUS_LABELS } from '../../../core/config/route-data.types';
import { dossierStatusVariant, documentStatusVariant } from '../../../core/utils/status-variant.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';

@Component({
  selector: 'app-portal-dossier-view',
  imports: [FileUploadComponent, ReactiveFormsModule, DatePipe, RouterLink, DsCardComponent, DsBadgeComponent],
  templateUrl: './dossier-view.component.html',
  styleUrl: './dossier-view.component.scss',
})
export class DossierViewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly portalDossierService = inject(PortalDossierService);
  private readonly notifications = inject(NotificationService);

  protected readonly DocumentStatus = DocumentStatus;
  protected readonly statusVariant = dossierStatusVariant;
  protected readonly documentStatusVariant = documentStatusVariant;

  protected readonly dossier = signal<Dossier | null>(null);
  protected readonly loading = signal(true);
  protected readonly working = signal(false);

  protected readonly fileControls = new Map<number, FormControl<FileUploadValue | null>>();

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.load(id);
    });
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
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
      error: () => this.working.set(false),
    });
  }

  private load(id: number): void {
    this.loading.set(true);
    this.portalDossierService.get(id).subscribe((dossier) => {
      this.dossier.set(dossier);
      this.loading.set(false);
      this.working.set(false);
      this.setupFileControls(dossier.documents);
    });
  }

  private setupFileControls(documents: DossierDocument[]): void {
    this.fileControls.clear();
    documents.forEach((doc) => this.fileControls.set(doc.id, new FormControl<FileUploadValue | null>(null)));
  }
}
