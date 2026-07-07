import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { StatusBadgeComponent, FileUploadComponent, FileUploadValue } from '../../../shared';
import { PortalDossierService } from '../data/portal-dossier.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Dossier, DossierDocument, DocumentStatus } from '../../../core/models/dossier/dossier.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';

@Component({
  selector: 'app-portal-dossier-view',
  imports: [StatusBadgeComponent, FileUploadComponent, ReactiveFormsModule, DatePipe],
  templateUrl: './dossier-view.component.html',
  styleUrl: './dossier-view.component.scss',
})
export class DossierViewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly portalDossierService = inject(PortalDossierService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly notifications = inject(NotificationService);

  protected readonly DocumentStatus = DocumentStatus;

  protected readonly dossier = signal<Dossier | null>(null);
  protected readonly documentTypes = signal<Map<number, DocumentType>>(new Map());
  protected readonly loading = signal(true);
  protected readonly working = signal(false);

  protected readonly fileControls = new Map<number, FormControl<FileUploadValue | null>>();

  ngOnInit(): void {
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => {
      this.documentTypes.set(new Map(response.data.map((dt) => [dt.id, dt])));
    });

    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.load(id);
    });
  }

  protected documentTypeLabel(documentTypeId: number): string {
    return this.documentTypes().get(documentTypeId)?.label ?? `#${documentTypeId}`;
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
