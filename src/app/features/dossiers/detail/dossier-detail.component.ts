import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { StatusBadgeComponent, FileUploadComponent, FileUploadValue } from '../../../shared';
import { DossierService } from '../data/dossier.service';
import { DossierWorkflowService } from '../data/dossier-workflow.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Dossier, DossierDocument, DocumentStatus } from '../../../core/models/dossier/dossier.model';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';

@Component({
  selector: 'app-dossier-detail',
  imports: [RouterLink, StatusBadgeComponent, FileUploadComponent, ReactiveFormsModule, DatePipe],
  templateUrl: './dossier-detail.component.html',
  styleUrl: './dossier-detail.component.scss',
})
export class DossierDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dossierService = inject(DossierService);
  private readonly workflowService = inject(DossierWorkflowService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly DocumentStatus = DocumentStatus;

  protected readonly dossier = signal<Dossier | null>(null);
  protected readonly client = signal<Client | null>(null);
  protected readonly vehicle = signal<Vehicle | null>(null);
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

  protected advance(): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    this.working.set(true);
    this.workflowService.advance(dossier.id).subscribe({
      next: (updated) => {
        this.applyUpdatedDossier(updated);
        this.notifications.success('Dossier avancé.');
      },
      error: () => this.working.set(false),
    });
  }

  protected assignToMe(): void {
    const dossier = this.dossier();
    const me = this.authService.currentUser;
    if (!dossier || !me) {
      return;
    }
    this.working.set(true);
    this.workflowService.assign(dossier.id, me.id).subscribe({
      next: (updated) => {
        this.applyUpdatedDossier(updated);
        this.notifications.success('Dossier assigné.');
      },
      error: () => this.working.set(false),
    });
  }

  protected cancelDossier(): void {
    const dossier = this.dossier();
    if (!dossier || !window.confirm('Annuler ce dossier ?')) {
      return;
    }
    this.working.set(true);
    this.workflowService.cancel(dossier.id).subscribe({
      next: (updated) => {
        this.applyUpdatedDossier(updated);
        this.notifications.success('Dossier annulé.');
      },
      error: () => this.working.set(false),
    });
  }

  protected deleteDossier(): void {
    const dossier = this.dossier();
    if (!dossier || !window.confirm(`Supprimer le dossier "${dossier.reference}" ?`)) {
      return;
    }
    this.dossierService.delete(dossier.id).subscribe(() => {
      this.notifications.success('Dossier supprimé.');
      this.router.navigate(['/dossiers']);
    });
  }

  protected uploadDocument(doc: DossierDocument): void {
    const dossier = this.dossier();
    const value = this.fileControlFor(doc.id).value;
    if (!dossier || !value) {
      return;
    }
    this.working.set(true);
    this.workflowService.uploadDocument(dossier.id, doc.id, value.file).subscribe({
      next: () => {
        this.notifications.success('Document déposé.');
        this.load(dossier.id);
      },
      error: () => this.working.set(false),
    });
  }

  protected validateDocument(doc: DossierDocument, statut: DocumentStatus.Valide | DocumentStatus.Rejete): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    const commentaire =
      statut === DocumentStatus.Rejete ? (window.prompt('Motif du rejet (optionnel) :') ?? undefined) : undefined;

    this.working.set(true);
    this.workflowService.validateDocument(dossier.id, doc.id, statut, commentaire).subscribe({
      next: () => {
        this.notifications.success(statut === DocumentStatus.Valide ? 'Document validé.' : 'Document rejeté.');
        this.load(dossier.id);
      },
      error: () => this.working.set(false),
    });
  }

  private applyUpdatedDossier(updated: Dossier): void {
    this.dossier.set(updated);
    this.setupFileControls(updated.documents);
    this.working.set(false);
  }

  private load(id: number): void {
    this.loading.set(true);
    this.dossierService.get(id).subscribe((dossier) => {
      this.dossier.set(dossier);
      this.loading.set(false);
      this.working.set(false);
      this.setupFileControls(dossier.documents);
      this.clientService.get(dossier.clientId).subscribe((c) => this.client.set(c));
      this.vehicleService.get(dossier.vehicleId).subscribe((v) => this.vehicle.set(v));
    });
  }

  private setupFileControls(documents: DossierDocument[]): void {
    this.fileControls.clear();
    documents.forEach((doc) => this.fileControls.set(doc.id, new FormControl<FileUploadValue | null>(null)));
  }
}
