import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FileUploadComponent, FileUploadValue, HelpTooltipComponent, FilePickerDrawerComponent } from '../../../shared';
import { DossierService } from '../data/dossier.service';
import { DossierWorkflowService } from '../data/dossier-workflow.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { FichierService } from '../../fichiers/data/fichier.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { Dossier, DossierDocument, DocumentStatus } from '../../../core/models/dossier/dossier.model';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { ProcessStep, ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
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
    FilePickerDrawerComponent,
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
  private readonly fichierService = inject(FichierService);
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

  /** "Choisir un fichier existant" (plan Bloc 3) — picker state, scoped to whichever document slot triggered it. */
  protected readonly pickerOpen = signal(false);
  protected readonly pickerFiles = signal<Fichier[]>([]);
  protected readonly pickerMeta = signal<PaginationMeta | null>(null);
  protected readonly pickerLoading = signal(false);
  protected readonly pickerSearch = signal('');
  private pickerTarget: DossierDocument | null = null;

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

  /** Opens the picker pre-filtered to this dossier's own client — the "plus probables à réutiliser" preselection (plan Bloc 3). */
  protected openPicker(doc: DossierDocument): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    this.pickerTarget = doc;
    this.pickerSearch.set('');
    this.pickerOpen.set(true);
    this.loadPickerFiles(1);
  }

  protected closePicker(): void {
    this.pickerOpen.set(false);
    this.pickerTarget = null;
  }

  protected onPickerSearch(value: string): void {
    this.pickerSearch.set(value);
    this.loadPickerFiles(1);
  }

  protected onPickerPageChange(page: number): void {
    this.loadPickerFiles(page);
  }

  protected onFilePicked(fichier: Fichier): void {
    const dossier = this.dossier();
    const doc = this.pickerTarget;
    if (!dossier || !doc) {
      return;
    }
    this.working.set(true);
    this.workflowService.attachDocument(dossier.id, doc.id, fichier.id).subscribe({
      next: () => {
        this.notifications.success('Fichier attaché depuis la bibliothèque.');
        this.closePicker();
        this.load(dossier.id);
      },
      error: () => this.working.set(false),
    });
  }

  /**
   * Removes only the Fichier↔document link — the underlying library file is
   * untouched and stays available elsewhere (plan Bloc 4's DEFAULT action on
   * a dossier; permanent deletion is only possible from the library screen).
   */
  protected detachDocument(doc: DossierDocument): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    this.confirmDialog
      .confirm({
        title: 'Détacher le fichier',
        message:
          'Retirer ce fichier de cette pièce ? Le fichier reste disponible dans la bibliothèque et sur les autres dossiers qui l\'utilisent.',
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.working.set(true);
        this.workflowService.detachDocument(dossier.id, doc.id).subscribe({
          next: () => {
            this.notifications.success('Fichier détaché.');
            this.load(dossier.id);
          },
          error: () => this.working.set(false),
        });
      });
  }

  private loadPickerFiles(page: number): void {
    const dossier = this.dossier();
    if (!dossier) {
      return;
    }
    this.pickerLoading.set(true);
    this.fichierService
      .list({ client_id: dossier.clientId, search: this.pickerSearch(), page })
      .subscribe((response) => {
        this.pickerFiles.set(response.data);
        this.pickerMeta.set(response.meta);
        this.pickerLoading.set(false);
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
