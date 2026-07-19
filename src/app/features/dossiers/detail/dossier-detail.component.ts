import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FileUploadComponent, FileUploadValue, HelpTooltipComponent } from '../../../shared';
import { DossierService } from '../data/dossier.service';
import { DossierWorkflowService } from '../data/dossier-workflow.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { Dossier, DossierDocument, DocumentStatus } from '../../../core/models/dossier/dossier.model';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { ProcessStep, ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { DOSSIER_STATUS_LABELS, DOCUMENT_STATUS_LABELS } from '../../../core/config/route-data.types';
import { dossierStatusVariant, documentStatusVariant } from '../../../core/utils/status-variant.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { FacturationCardComponent } from './facturation-card/facturation-card.component';
import { PaiementsCardComponent } from './paiements-card/paiements-card.component';

export type StepState = 'done' | 'current' | 'upcoming' | 'cancelled';

@Component({
  selector: 'app-dossier-detail',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    DatePipe,
    FileUploadComponent,
    HelpTooltipComponent,
    DsCardComponent,
    DsBadgeComponent,
    FacturationCardComponent,
    PaiementsCardComponent,
  ],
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
  private readonly processTemplateService = inject(ProcessTemplateService);
  protected readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly Permission = Permission;
  protected readonly DocumentStatus = DocumentStatus;
  protected readonly statusVariant = dossierStatusVariant;
  protected readonly documentStatusVariant = documentStatusVariant;

  protected readonly dossier = signal<Dossier | null>(null);
  protected readonly client = signal<Client | null>(null);
  protected readonly vehicle = signal<Vehicle | null>(null);
  protected readonly processTemplate = signal<ProcessTemplate | null>(null);
  protected readonly documentTypes = signal<Map<number, DocumentType>>(new Map());
  protected readonly loading = signal(true);
  protected readonly working = signal(false);

  protected readonly fileControls = new Map<number, FormControl<FileUploadValue | null>>();
  /** Optional expiry date typed by staff before validating a document (widget "Rappel de renouvellement"). */
  protected readonly expirationControls = new Map<number, FormControl<string>>();

  ngOnInit(): void {
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => {
      this.documentTypes.set(new Map(response.data.map((dt) => [dt.id, dt])));
    });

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

  protected documentTypeLabel(documentTypeId: number): string {
    return this.documentTypes().get(documentTypeId)?.label ?? `#${documentTypeId}`;
  }

  protected fileControlFor(documentId: number): FormControl<FileUploadValue | null> {
    return this.fileControls.get(documentId)!;
  }

  protected expirationControlFor(documentId: number): FormControl<string> {
    return this.expirationControls.get(documentId)!;
  }

  /** Step state for the process tracker — derived from etapeCourante's position in the template, not stored separately. */
  protected stepState(step: ProcessStep, index: number): StepState {
    const dossier = this.dossier();
    const template = this.processTemplate();
    if (!dossier || !template) {
      return 'upcoming';
    }
    const currentIndex = template.etapes.findIndex((s) => s.code === dossier.etapeCourante);

    if (dossier.statut === 'annule' || dossier.statut === 'rejete') {
      return index <= currentIndex ? 'done' : 'cancelled';
    }
    if (dossier.statut === 'finalise') {
      return 'done';
    }
    if (index < currentIndex) {
      return 'done';
    }
    if (index === currentIndex) {
      return 'current';
    }
    return 'upcoming';
  }

/** Reached-on event for a step: the creation event for the first step, otherwise the matching "etape" event, if the dossier has already reached it. */
  protected stepEvent(step: ProcessStep, index: number): { createdAt: string; auteur: string } | null {
    const dossier = this.dossier();
    if (!dossier) {
      return null;
    }
    if (index === 0) {
      const creation = dossier.historique.find((e) => e.type === 'creation');
      return creation ?? { createdAt: dossier.dateCreation, auteur: '' };
    }
    return [...dossier.historique].reverse().find((e) => e.type === 'etape' && e.libelle.includes(step.label)) ?? null;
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
    if (!dossier) {
      return;
    }
    this.confirmDialog
      .confirm({ title: 'Annuler le dossier', message: 'Annuler ce dossier ?', danger: true })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.working.set(true);
        this.workflowService.cancel(dossier.id).subscribe({
          next: (updated) => {
            this.applyUpdatedDossier(updated);
            this.notifications.success('Dossier annulé.');
          },
          error: () => this.working.set(false),
        });
      });
  }

  protected rejectDossier(): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    const motif = window.prompt('Motif du rejet (obligatoire) :');
    if (!motif) {
      return;
    }
    this.working.set(true);
    this.workflowService.reject(dossier.id, motif).subscribe({
      next: (updated) => {
        this.applyUpdatedDossier(updated);
        this.notifications.success('Dossier rejeté.');
      },
      error: () => this.working.set(false),
    });
  }

  protected deleteDossier(): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    this.confirmDialog
      .confirm({
        title: 'Supprimer le dossier',
        message: `Supprimer le dossier "${dossier.reference}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.dossierService.delete(dossier.id).subscribe(() => {
          this.notifications.success('Dossier supprimé.');
          this.router.navigate(['/dossiers']);
        });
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
    const dateExpiration =
      statut === DocumentStatus.Valide ? this.expirationControls.get(doc.id)?.value || undefined : undefined;

    this.working.set(true);
    this.workflowService.validateDocument(dossier.id, doc.id, statut, commentaire, dateExpiration).subscribe({
      next: () => {
        this.notifications.success(statut === DocumentStatus.Valide ? 'Document validé.' : 'Document rejeté.');
        this.load(dossier.id);
      },
      error: () => this.working.set(false),
    });
  }

  protected onDossierUpdated(updated: Dossier): void {
    this.applyUpdatedDossier(updated);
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
      this.processTemplateService.get(dossier.processTemplateId).subscribe((pt) => this.processTemplate.set(pt));
    });
  }

  private setupFileControls(documents: DossierDocument[]): void {
    this.fileControls.clear();
    this.expirationControls.clear();
    documents.forEach((doc) => {
      this.fileControls.set(doc.id, new FormControl<FileUploadValue | null>(null));
      this.expirationControls.set(doc.id, new FormControl<string>(doc.dateExpiration ?? '', { nonNullable: true }));
    });
  }
}
