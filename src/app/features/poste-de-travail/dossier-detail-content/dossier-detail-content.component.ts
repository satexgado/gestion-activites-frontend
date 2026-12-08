import { Component, DestroyRef, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import type { Subscription } from 'rxjs';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { FileUploadComponent } from '../../../shared/ui/file-upload/file-upload.component';
import type { FileUploadValue } from '../../../shared/ui/file-upload/file-upload.component';
import { FilePickerDrawerComponent } from '../../../shared/ui/file-picker-drawer/file-picker-drawer.component';
import { PaiementsCardComponent } from '../../dossiers/detail/paiements-card/paiements-card.component';
import { DepensesCardComponent } from '../../dossiers/detail/depenses-card/depenses-card.component';
import { PreviewDrawerComponent } from '../../../shared/ui/preview-drawer/preview-drawer.component';
import { ImageLightboxComponent } from '../../../shared/ui/image-lightbox/image-lightbox.component';
import { DossierWorkflowService } from '../../dossiers/data/dossier-workflow.service';
import { DossierService } from '../../dossiers/data/dossier.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { FichierService } from '../../fichiers/data/fichier.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { TitulaireService } from '../../vehicles/data/titulaire.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { Dossier, DossierDocument, DocumentStatus, DossierStatus } from '../../../core/models/dossier/dossier.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { Client, ClientType } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { Titulaire, TitulaireType } from '../../../core/models/titulaire/titulaire.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import { financialStatusVariant, FINANCIAL_STATUS_LABELS } from '../../../core/utils/financial-status.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { formatBytes } from '../../../core/utils/file-size.util';
import { fileIcon } from '../../../core/utils/file-icon.util';
import { filePreviewKind, previewBlob } from '../../../core/utils/file-preview-kind.util';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { buildAcceptAttribute, DEFAULT_UPLOAD_MAX_SIZE_MO } from '../../../core/utils/file-accept.util';
import { buildProcessSteps } from '../../../core/utils/dossier-process-steps.util';
import { dossierPriorityAction, DossierPriorityActionId } from '../../../core/utils/dossier-priority-action.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { AssignDossierModalComponent } from '../assign-dossier-modal/assign-dossier-modal.component';
import { ChangeEtapeModalComponent } from '../change-etape-modal/change-etape-modal.component';
import { RenseignerTitulaireModalComponent } from '../renseigner-titulaire-modal/renseigner-titulaire-modal.component';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { DossierEditComponent } from '../../dossiers/edit/dossier-edit.component';

/**
 * Content of the desktop detail panel / mobile detail bottom-sheet — a single component so the
 * two never carry duplicated logic (see plan doc Bloc 3). Reproduces the reference mockup's
 * panel sections (identity + priority action, avancement, financier, pièces, "…" menu) but
 * reuses real existing pieces wherever one exists: `app-facturation-card` (already covers
 * prix/paiement/dépense/facture end to end — nothing rebuilt there), `ds-process-stepper` +
 * dossier-process-steps.util.ts (same computation as dossier-detail.component.ts), the same
 * `DossierWorkflowService` methods dossier-detail itself calls for every piece action.
 *
 * Deliberately narrower than dossier-detail.component.ts on a few points not central to a quick
 * work-queue action (see plan doc Bloc 6 "écarts volontaires") : no offline-queue integration, no
 * image lightbox preview, no remote-update polling — this panel is for fast triage, "Ouvrir la
 * page complète" is the escape hatch to the full screen when any of that is needed.
 */
@Component({
  selector: 'app-dossier-detail-content',
  imports: [
    RouterLink,
    DatePipe,
    ReactiveFormsModule,
    DsBadgeComponent,
    FileUploadComponent,
    FilePickerDrawerComponent,
    PaiementsCardComponent,
    DepensesCardComponent,
    PreviewDrawerComponent,
    ImageLightboxComponent,
    AssignDossierModalComponent,
    ChangeEtapeModalComponent,
    RenseignerTitulaireModalComponent,
    ModalShellComponent,
    DossierEditComponent,
  ],
  templateUrl: './dossier-detail-content.component.html',
  styleUrl: './dossier-detail-content.component.scss',
  providers: [DatePipe],
})
export class DossierDetailContentComponent {
  private readonly workflowService = inject(DossierWorkflowService);
  private readonly dossierService = inject(DossierService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly fichierService = inject(FichierService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly titulaireService = inject(TitulaireService);
  protected readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly sanitizer = inject(DomSanitizer);
  /** The in-flight preview request(s): closing, switching file or leaving the screen cancels them, so a late response can't resurrect a closed preview or leak its object URL. */
  private previewRequest: Subscription | null = null;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly dossier = input.required<Dossier>();
  /** True while the parent is still fetching this dossier's full shape (loadFullDossier) — gates
   * the priority-action button/why hint with a skeleton instead of showing the row's approximate
   * (dossier-wide, not étape-scoped) priority and then silently swapping to the precise one. */
  readonly loading = input<boolean>(false);
  readonly dossierUpdated = output<Dossier>();
  readonly dossierDeleted = output<number>();
  readonly openNouveauDossierPourClient = output<number>();

  protected readonly Permission = Permission;
  protected readonly DocumentStatus = DocumentStatus;
  protected readonly statusVariant = dossierStatusVariant;
  protected readonly financialStatusVariant = financialStatusVariant;
  protected readonly financialStatusLabels = FINANCIAL_STATUS_LABELS;
  protected readonly formatFcfa = formatFcfa;
  protected readonly formatBytes = formatBytes;
  protected readonly fileIcon = fileIcon;
  protected readonly ClientType = ClientType;
  protected readonly TitulaireType = TitulaireType;
  protected readonly datePipe = inject(DatePipe);

  protected readonly documentTypes = signal<Map<number, DocumentType>>(new Map());
  protected readonly menuOpen = signal(false);
  /** Dossier-wide actions only (priority button, M'assigner, advance) — per-piece actions use
   * workingDocIds() below instead, so busying one document's buttons doesn't also grey out
   * every other document's. */
  protected readonly working = signal(false);

  private readonly workingDocIds = signal<ReadonlySet<number>>(new Set());

  protected isDocWorking(docId: number): boolean {
    return this.workingDocIds().has(docId);
  }

  private setDocWorking(docId: number, value: boolean): void {
    this.workingDocIds.update((current) => {
      const next = new Set(current);
      value ? next.add(docId) : next.delete(docId);
      return next;
    });
  }

  protected readonly assignModalOpen = signal(false);
  protected readonly changeEtapeModalOpen = signal(false);
  protected readonly editDossierModalOpen = signal(false);
  protected readonly renseignerTitulaireModalOpen = signal(false);

  // ---- Aperçus client/véhicule/titulaire (tiroirs, remplacent la navigation routerLink du menu
  // "…") — le résumé déjà tenu par le dossier (dossier().client etc.) est trop mince pour
  // l'aperçu, donc chaque ouverture déclenche un vrai fetch de l'entité complète. ----
  protected readonly clientPreviewOpen = signal(false);
  protected readonly clientPreviewLoading = signal(false);
  protected readonly clientPreview = signal<Client | null>(null);

  protected readonly vehiclePreviewOpen = signal(false);
  protected readonly vehiclePreviewLoading = signal(false);
  protected readonly vehiclePreview = signal<Vehicle | null>(null);

  protected readonly titulairePreviewOpen = signal(false);
  protected readonly titulairePreviewLoading = signal(false);
  protected readonly titulairePreview = signal<Titulaire | null>(null);

  // ---- Aperçu fichier (tiroir, remplace l'ouverture dans un nouvel onglet) — même pattern que
  // dossier-detail.component.ts (openFilePreview/closeFilePreview), préfixé pareil. ----
  protected readonly filePreviewOpen = signal(false);
  protected readonly filePreviewLoading = signal(false);
  protected readonly filePreviewFichier = signal<Fichier | null>(null);
  protected readonly filePreviewMediaLoading = signal(false);
  protected readonly filePreviewMediaUrl = signal<string | SafeResourceUrl | null>(null);
  protected readonly filePreviewMediaError = signal(false);
  private filePreviewObjectUrl: string | null = null;
  protected readonly filePreviewKind = computed(() => filePreviewKind(this.filePreviewFichier()?.mimeType));

  protected readonly lightboxOpen = signal(false);
  protected readonly lightboxSrc = signal<string | null>(null);

  // ---- Financier (bloc compact, remplace app-facturation-card — voir plan) ----
  protected readonly paiementsDrawerOpen = signal(false);
  protected readonly depensesDrawerOpen = signal(false);
  protected readonly confirmPrixOpen = signal(false);
  protected readonly confirmingPrix = signal(false);
  protected readonly downloadingInvoice = signal(false);
  protected readonly canDownloadInvoice = computed(
    () => this.dossier().statut === DossierStatus.Finalise && this.dossier().prix !== null
  );
  private readonly minTotalPayeValidator: ValidatorFn = (control) => {
    let totalPaye: number | undefined;
    try {
      totalPaye = this.dossier()?.totalPaye;
    } catch {
      return null;
    }
    if (control.value == null || totalPaye == null) {
      return null;
    }
    return control.value < totalPaye ? { belowTotalPaye: { min: totalPaye } } : null;
  };

  protected readonly confirmPrixForm = this.fb.group({
    prix: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), this.minTotalPayeValidator]),
  });

  protected readonly pickerOpen = signal(false);
  protected readonly pickerFiles = signal<Fichier[]>([]);
  protected readonly pickerMeta = signal<PaginationMeta | null>(null);
  protected readonly pickerLoading = signal(false);
  protected readonly pickerSearch = signal('');
  private pickerTargetDocumentId: number | null = null;

  private readonly fileControls = new Map<number, FormControl<FileUploadValue | null>>();
  private readonly expirationControls = new Map<number, FormControl<string>>();

  /** Which piece's inline panel is open, and what it's showing — a single-slot state (only one
   * piece's panel open at a time) mirrors `pieceExpanded()` never needing to coordinate two
   * panels open simultaneously in this narrow ~294px column. */
  protected readonly pieceExpanded = signal<{ docId: number; mode: 'menu' | 'upload' | 'expiration' } | null>(null);

  protected readonly priority = computed(() => dossierPriorityAction(this.dossier()));
  /** Names (not just the count) of the current étape's missing/rejected required pièces, for the
   * "Manque : X." hint when priority().action === 'ajouterPiece' — mirrors
   * dossier-detail.component.ts's missingRequiredDocuments(), scoped to Manquant/Rejete only
   * (not EnAttente, which is the separate 'validerPieces' action/label). */
  protected readonly missingPieceNames = computed<string[]>(() => {
    const dossier = this.dossier();
    const template = dossier.processTemplate;
    if (!template) return [];
    const steps = [...template.etapes].sort((a, b) => a.ordre - b.ordre);
    const currentIndex = steps.findIndex((s) => s.code === dossier.etapeCourante);
    const isFinalizing = currentIndex === -1 || currentIndex === steps.length - 1;
    return dossier.documents
      .filter((d) => d.obligatoire && (d.etapeCode === dossier.etapeCourante || (isFinalizing && !d.etapeCode)))
      .filter((d) => d.statut === DocumentStatus.Manquant || d.statut === DocumentStatus.Rejete)
      .map((d) => this.documentTypeLabel(d.documentTypeId));
  });
  protected readonly processSteps = computed(() => buildProcessSteps(this.dossier(), this.datePipe));
  protected readonly isTerminal = computed(() =>
    [DossierStatus.Annule, DossierStatus.Rejete].includes(this.dossier().statut)
  );
  /** Whether the price can still be confirmed/edited — same "dossier actif" definition as the
   * backend's Dossier::scopeActive() (not finalisé/annulé/rejeté). Distinct from `isTerminal`,
   * which excludes Finalise since that's still used elsewhere (e.g. canDownloadInvoice). */
  protected readonly canEditPrix = computed(
    () => ![DossierStatus.Finalise, DossierStatus.Annule, DossierStatus.Rejete].includes(this.dossier().statut)
  );

  /** Structural actions (Modifier/Assigner/Changer d'étape/Supprimer) require dossiers:write, but
   * a finalisé dossier needs full access — mirrors DossierPolicy::manage()/delete() server-side. */
  protected readonly finaliseBlocked = computed(
    () => this.dossier().statut === DossierStatus.Finalise && !this.authService.isFullAccess
  );
  protected readonly finaliseBlockedTitle = 'Ce dossier est finalisé — seul un administrateur peut le modifier.';

  /** Same convention as dossier-list.component.ts/dossier-detail.component.ts's own
   * deleteBlockedReason() — mirrors DossierController::destroy()'s paiements/dépenses guard,
   * plus the finalisé rule shared with the other structural actions above. */
  protected deleteBlockedReason(): string | null {
    const d = this.dossier();
    if (d.paiements?.length) return 'Ce dossier a des paiements enregistrés — ne peut pas être supprimé';
    if (d.depenses?.length) return 'Ce dossier a des dépenses enregistrées — ne peut pas être supprimé';
    if (this.finaliseBlocked()) return 'Ce dossier est finalisé — seul un administrateur peut le supprimer.';
    return null;
  }

  /** The list row's abbreviated shape (see PosteDeTravailPageComponent.loadFullDossier) briefly
   * renders here before the full dossier (with real `documents`) arrives — `null` during that
   * flash. Counted straight off `documents` (always the full array once loaded, unlike the
   * list-only `documentsManquantsCount`/`documentsAValiderCount` aggregate fields, which
   * DossierController::show() never populates — those two only ever exist on list rows). */
  protected readonly piecesCount = computed<{ validated: number; total: number } | null>(() => {
    const dossier = this.dossier();
    const total = dossier.documents.length;
    if (total === 0 && ((dossier.documentsManquantsCount ?? 0) > 0 || (dossier.documentsAValiderCount ?? 0) > 0)) {
      return null;
    }
    return { validated: dossier.documents.filter((d) => d.statut === DocumentStatus.Valide).length, total };
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.previewRequest?.unsubscribe();
      this.revokeFilePreviewMediaUrl();
    });
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => {
      this.documentTypes.set(new Map(response.data.map((dt) => [dt.id, dt])));
    });
  }

  protected statusLabel(): string {
    return DOSSIER_STATUS_LABELS[this.dossier().statut]?.label ?? this.dossier().statut;
  }

  protected pieceIcon(statut: DocumentStatus): string {
    switch (statut) {
      case DocumentStatus.Manquant:
        return 'fas fa-exclamation-circle';
      case DocumentStatus.Rejete:
        return 'fas fa-times-circle';
      case DocumentStatus.EnAttente:
        return 'fas fa-hourglass-half';
      case DocumentStatus.Valide:
        return 'fas fa-check-circle';
    }
  }

  protected pieceCaption(doc: DossierDocument): string {
    switch (doc.statut) {
      case DocumentStatus.Manquant:
        return 'jamais déposée';
      case DocumentStatus.Rejete:
        return 'rejetée — à remplacer';
      case DocumentStatus.EnAttente:
        return 'déposée, à contrôler';
      case DocumentStatus.Valide:
        return doc.dateExpiration
          ? `validée · expire le ${this.datePipe.transform(doc.dateExpiration, 'dd/MM/yyyy')}`
          : 'validée';
    }
  }

  protected documentTypeLabel(documentTypeId: number): string {
    return this.documentTypes().get(documentTypeId)?.label ?? `#${documentTypeId}`;
  }

  protected fileControlFor(documentId: number): FormControl<FileUploadValue | null> {
    let control = this.fileControls.get(documentId);
    if (!control) {
      control = new FormControl<FileUploadValue | null>(null);
      this.fileControls.set(documentId, control);
    }
    return control;
  }

  protected acceptFor(documentTypeId: number): string {
    return buildAcceptAttribute(this.documentTypes().get(documentTypeId)?.extensionsAutorisees);
  }

  protected maxSizeMoFor(documentTypeId: number): number {
    return this.documentTypes().get(documentTypeId)?.tailleMaxMo ?? DEFAULT_UPLOAD_MAX_SIZE_MO;
  }

  protected expirationControlFor(documentId: number): FormControl<string> {
    let control = this.expirationControls.get(documentId);
    if (!control) {
      const doc = this.dossier().documents.find((d) => d.id === documentId);
      control = new FormControl<string>(doc?.dateExpiration ?? '', { nonNullable: true });
      this.expirationControls.set(documentId, control);
    }
    return control;
  }

  // ---- Pièce panel (menu "…"/upload/expiration — un seul ouvert à la fois par pièce) ----

  protected isPieceMode(docId: number, mode: 'menu' | 'upload' | 'expiration'): boolean {
    const current = this.pieceExpanded();
    return current?.docId === docId && current.mode === mode;
  }

  protected togglePieceMenu(docId: number): void {
    this.pieceExpanded.update((current) => (current?.docId === docId && current.mode === 'menu' ? null : { docId, mode: 'menu' }));
  }

  protected togglePieceUpload(docId: number): void {
    this.pieceExpanded.update((current) => (current?.docId === docId && current.mode === 'upload' ? null : { docId, mode: 'upload' }));
  }

  protected openPieceExpiration(docId: number): void {
    this.pieceExpanded.set({ docId, mode: 'expiration' });
  }

  protected closePieceExpanded(): void {
    this.pieceExpanded.set(null);
  }

  protected showRejectReason(doc: DossierDocument): void {
    this.notifications.info(doc.commentaire || 'Aucun motif renseigné.', 'Motif du rejet');
    this.closePieceExpanded();
  }

  protected saveDocumentExpiration(doc: DossierDocument): void {
    const dateExpiration = this.expirationControlFor(doc.id).value || null;
    this.setDocWorking(doc.id, true);
    this.workflowService.updateDocumentExpiration(this.dossier().id, doc.id, dateExpiration).subscribe({
      next: () => {
        this.setDocWorking(doc.id, false);
        this.notifications.success("Date d'expiration enregistrée.");
        this.closePieceExpanded();
        this.reload();
      },
      error: () => {
        this.setDocWorking(doc.id, false);
        this.notifications.error("Impossible d'enregistrer la date d'expiration.");
      },
    });
  }

  private reload(): void {
    this.dossierService.get(this.dossier().id).subscribe((updated) => this.dossierUpdated.emit(updated));
  }

  // ---- Priority action ----

  protected runPriorityAction(action: DossierPriorityActionId = this.priority().action): void {
    switch (action) {
      case 'advance':
        this.advance();
        break;
      case 'rouvrir':
        this.reopen();
        break;
      case 'confirmPrix':
        this.openConfirmPrixForm();
        break;
      case 'enregistrerPaiement':
        this.openPaiementsDrawer();
        break;
      case 'telechargerFacture':
        this.downloadFacture();
        break;
      case 'renseignerTitulaire':
        this.renseignerTitulaireModalOpen.set(true);
        break;
      case 'validerPieces':
      case 'ajouterPiece':
        this.host.nativeElement.querySelector(`#pdt-pieces-${this.dossier().id}`)?.scrollIntoView({ behavior: 'smooth' });
        break;
    }
  }

  private advance(): void {
    this.working.set(true);
    this.workflowService.advance(this.dossier().id, this.dossier().updatedAt).subscribe({
      next: (updated) => {
        this.working.set(false);
        this.notifications.success('Dossier avancé à l\'étape suivante.');
        this.dossierUpdated.emit(updated);
      },
      error: () => {
        this.working.set(false);
        this.notifications.error("Impossible de faire avancer ce dossier.");
      },
    });
  }

  /** Reopening a cancelled/rejected dossier must NOT go through advance() — that method enforces
   * the required-documents guard, which is exactly the kind of thing that often got a dossier
   * rejected in the first place. setEtape() to the dossier's own current step is the backend's
   * actual reopen path (skips that guard, clears date_cloture) — see plan doc. */
  private reopen(): void {
    this.working.set(true);
    this.workflowService.setEtape(this.dossier().id, this.dossier().etapeCourante, this.dossier().updatedAt).subscribe({
      next: (updated) => {
        this.working.set(false);
        this.notifications.success('Dossier rouvert.');
        this.dossierUpdated.emit(updated);
      },
      error: () => {
        this.working.set(false);
        this.notifications.error('Impossible de rouvrir ce dossier.');
      },
    });
  }

  protected assignToMe(): void {
    const me = this.authService.currentUser;
    if (!me) return;
    this.working.set(true);
    this.workflowService.assign(this.dossier().id, me.id, this.dossier().updatedAt).subscribe({
      next: (updated) => {
        this.working.set(false);
        this.notifications.success('Dossier assigné.');
        this.dossierUpdated.emit(updated);
      },
      error: () => {
        this.working.set(false);
        this.notifications.error("Impossible de vous assigner ce dossier.");
      },
    });
  }

  // ---- Financier ----

  protected openPaiementsDrawer(): void {
    this.paiementsDrawerOpen.set(true);
  }

  protected closePaiementsDrawer(): void {
    this.paiementsDrawerOpen.set(false);
  }

  protected openDepensesDrawer(): void {
    this.depensesDrawerOpen.set(true);
  }

  protected closeDepensesDrawer(): void {
    this.depensesDrawerOpen.set(false);
  }

  protected openConfirmPrixForm(): void {
    this.confirmPrixForm.reset({ prix: this.dossier().prix });
    this.confirmPrixOpen.set(true);
  }

  protected cancelConfirmPrixForm(): void {
    this.confirmPrixOpen.set(false);
  }

  protected confirmPrix(): void {
    if (this.confirmPrixForm.invalid) {
      this.confirmPrixForm.markAllAsTouched();
      return;
    }
    const isEdit = this.dossier().prix !== null;
    const prix = this.confirmPrixForm.getRawValue().prix!;
    this.confirmingPrix.set(true);
    this.workflowService.confirmPrix(this.dossier().id, prix, this.dossier().updatedAt).subscribe({
      next: (updated) => {
        this.confirmingPrix.set(false);
        this.confirmPrixOpen.set(false);
        this.notifications.success(isEdit ? 'Prix modifié.' : 'Prix confirmé.');
        this.dossierUpdated.emit(updated);
      },
      error: (err: HttpErrorResponse) => {
        this.confirmingPrix.set(false);
        this.notifications.error(err.error?.message ?? 'Impossible de confirmer ce prix.');
      },
    });
  }

  // ---- Pieces ----

  protected uploadDocument(doc: DossierDocument): void {
    const value = this.fileControlFor(doc.id).value;
    if (!value) return;
    this.setDocWorking(doc.id, true);
    this.workflowService.uploadDocument(this.dossier().id, doc.id, value.file).subscribe({
      next: () => {
        this.setDocWorking(doc.id, false);
        this.notifications.success('Fichier envoyé.');
        this.fileControlFor(doc.id).reset(null);
        this.closePieceExpanded();
        this.reload();
      },
      error: () => {
        this.setDocWorking(doc.id, false);
        this.notifications.error("Impossible d'envoyer ce fichier.");
      },
    });
  }

  protected openPicker(doc: DossierDocument): void {
    this.pickerTargetDocumentId = doc.id;
    this.pickerSearch.set('');
    this.pickerOpen.set(true);
    this.loadPickerFiles(1);
  }

  protected closePicker(): void {
    this.pickerOpen.set(false);
    this.pickerTargetDocumentId = null;
  }

  protected onPickerSearch(value: string): void {
    this.pickerSearch.set(value);
    this.loadPickerFiles(1);
  }

  protected onPickerPageChange(page: number): void {
    this.loadPickerFiles(page);
  }

  private loadPickerFiles(page: number): void {
    this.pickerLoading.set(true);
    this.fichierService.list({ client_id: this.dossier().clientId, search: this.pickerSearch(), page }).subscribe({
      next: (response) => {
        this.pickerFiles.set(response.data);
        this.pickerMeta.set(response.meta);
        this.pickerLoading.set(false);
      },
      error: () => {
        this.pickerLoading.set(false);
        this.notifications.error('Impossible de charger la liste des fichiers.');
      },
    });
  }

  protected onFilePicked(fichier: Fichier): void {
    const documentId = this.pickerTargetDocumentId;
    if (documentId === null) return;
    this.setDocWorking(documentId, true);
    this.workflowService.attachDocument(this.dossier().id, documentId, fichier.id).subscribe({
      next: () => {
        this.setDocWorking(documentId, false);
        this.closePicker();
        this.closePieceExpanded();
        this.reload();
      },
      error: () => {
        this.setDocWorking(documentId, false);
        this.notifications.error("Impossible de rattacher ce fichier.");
      },
    });
  }

  protected detachDocument(doc: DossierDocument): void {
    this.confirmDialog
      .confirm({ title: 'Détacher la pièce', message: `Détacher le fichier de « ${this.documentTypeLabel(doc.documentTypeId)} » ?`, danger: true })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.setDocWorking(doc.id, true);
        this.workflowService.detachDocument(this.dossier().id, doc.id).subscribe({
          next: () => {
            this.setDocWorking(doc.id, false);
            this.notifications.success('Pièce détachée.');
            this.closePieceExpanded();
            this.reload();
          },
          error: () => {
            this.setDocWorking(doc.id, false);
            this.notifications.error('Impossible de détacher cette pièce.');
          },
        });
      });
  }

  /** Rejeter la pièce passe désormais par la petite modale partagée (voir openRejectPiece/
   * submitRejectReason) — cette méthode ne gère plus que la validation. */
  protected validateDocument(doc: DossierDocument): void {
    this.setDocWorking(doc.id, true);
    this.workflowService.validateDocument(this.dossier().id, doc.id, DocumentStatus.Valide).subscribe({
      next: () => {
        this.setDocWorking(doc.id, false);
        this.notifications.success('Pièce validée.');
        this.closePieceExpanded();
        this.reload();
      },
      error: () => {
        this.setDocWorking(doc.id, false);
        this.notifications.error('Impossible de valider cette pièce.');
      },
    });
  }

  // ---- Rejet (pièce ou dossier) — petite modale partagée, remplace window.prompt() ----

  protected readonly rejectReasonOpen = signal(false);
  protected readonly rejectReasonTarget = signal<{ kind: 'piece'; doc: DossierDocument } | { kind: 'dossier' } | null>(null);
  protected readonly rejectReasonForm = this.fb.group({ motif: this.fb.control('') });
  protected readonly rejectingReason = signal(false);

  protected openRejectPiece(doc: DossierDocument): void {
    this.rejectReasonTarget.set({ kind: 'piece', doc });
    this.rejectReasonForm.reset({ motif: '' });
    this.rejectReasonOpen.set(true);
    // Ne pas fermer le panneau de la pièce ici : son bouton déclencheur doit rester dans le DOM
    // pour que le focus-restore de ModalShellComponent puisse le retrouver à la fermeture. Le
    // panneau se referme seulement après un rejet effectif (voir submitRejectReason).
  }

  protected openRejectDossier(): void {
    this.rejectReasonTarget.set({ kind: 'dossier' });
    this.rejectReasonForm.reset({ motif: '' });
    this.rejectReasonOpen.set(true);
    // Idem : ne pas fermer "Autres actions" ici, sinon son bouton déclencheur disparaît du DOM
    // avant que la modale ne se referme et le focus-restore échoue silencieusement (retombe sur
    // <body>). Fermé seulement après un rejet effectif, ci-dessous.
  }

  protected cancelRejectReason(): void {
    this.rejectReasonOpen.set(false);
    this.rejectReasonTarget.set(null);
  }

  protected submitRejectReason(): void {
    const target = this.rejectReasonTarget();
    if (!target) return;
    const motif = this.rejectReasonForm.getRawValue().motif.trim();
    if (target.kind === 'dossier' && !motif) {
      this.notifications.error('Un motif est requis pour rejeter ce dossier.');
      return;
    }
    this.rejectingReason.set(true);
    if (target.kind === 'piece') {
      const docId = target.doc.id;
      this.setDocWorking(docId, true);
      this.workflowService.validateDocument(this.dossier().id, docId, DocumentStatus.Rejete, motif || undefined).subscribe({
        next: () => {
          this.rejectingReason.set(false);
          this.setDocWorking(docId, false);
          this.rejectReasonOpen.set(false);
          this.notifications.success('Pièce rejetée.');
          this.closePieceExpanded();
          this.reload();
        },
        error: () => {
          this.rejectingReason.set(false);
          this.setDocWorking(docId, false);
          this.notifications.error('Impossible de rejeter cette pièce.');
        },
      });
    } else {
      this.workflowService.reject(this.dossier().id, motif, this.dossier().updatedAt).subscribe({
        next: (updated) => {
          this.rejectingReason.set(false);
          this.rejectReasonOpen.set(false);
          this.menuOpen.set(false);
          this.dossierUpdated.emit(updated);
        },
        error: () => {
          this.rejectingReason.set(false);
          this.notifications.error('Impossible de rejeter ce dossier.');
        },
      });
    }
  }

  // ---- Aperçus client/véhicule/titulaire ----

  protected openClientPreview(clientId: number): void {
    // Ne pas fermer "Autres actions" ici — voir le commentaire de openRejectDossier() : ça
    // retirerait le bouton déclencheur du DOM avant que le tiroir ne se referme, cassant le
    // focus-restore de PreviewDrawerComponent.
    this.clientPreviewOpen.set(true);
    this.clientPreviewLoading.set(true);
    this.clientService.get(clientId).subscribe({
      next: (client) => {
        this.clientPreview.set(client);
        this.clientPreviewLoading.set(false);
      },
      error: () => {
        this.clientPreviewLoading.set(false);
        this.notifications.error("Impossible de charger l'aperçu du client.");
      },
    });
  }

  protected closeClientPreview(): void {
    this.clientPreviewOpen.set(false);
    this.clientPreview.set(null);
  }

  protected openVehiclePreview(vehicleId: number): void {
    // Voir le commentaire de openClientPreview() sur le focus-restore.
    this.vehiclePreviewOpen.set(true);
    this.vehiclePreviewLoading.set(true);
    this.vehicleService.get(vehicleId).subscribe({
      next: (vehicle) => {
        this.vehiclePreview.set(vehicle);
        this.vehiclePreviewLoading.set(false);
      },
      error: () => {
        this.vehiclePreviewLoading.set(false);
        this.notifications.error("Impossible de charger l'aperçu du véhicule.");
      },
    });
  }

  protected closeVehiclePreview(): void {
    this.vehiclePreviewOpen.set(false);
    this.vehiclePreview.set(null);
  }

  protected openTitulairePreview(titulaireId: number): void {
    // Voir le commentaire de openClientPreview() sur le focus-restore.
    this.titulairePreviewOpen.set(true);
    this.titulairePreviewLoading.set(true);
    this.titulaireService.get(titulaireId).subscribe({
      next: (titulaire) => {
        this.titulairePreview.set(titulaire);
        this.titulairePreviewLoading.set(false);
      },
      error: () => {
        this.titulairePreviewLoading.set(false);
        this.notifications.error("Impossible de charger l'aperçu du titulaire.");
      },
    });
  }

  protected closeTitulairePreview(): void {
    this.titulairePreviewOpen.set(false);
    this.titulairePreview.set(null);
  }

  // ---- Aperçu fichier — même enchaînement que dossier-detail.component.ts's openFilePreview() :
  // métadonnées d'abord (mimeType nécessaire pour choisir image/pdf/téléchargement seul), puis le
  // blob si un aperçu inline s'applique. ----

  protected openFilePreview(doc: DossierDocument): void {
    if (!doc.fichierId) {
      return;
    }
    this.filePreviewOpen.set(true);
    this.filePreviewLoading.set(true);
    this.revokeFilePreviewMediaUrl();
    this.previewRequest?.unsubscribe();
    this.previewRequest = this.fichierService.get(doc.fichierId).subscribe({
      next: (full) => {
        this.filePreviewFichier.set(full);
        this.filePreviewLoading.set(false);
        if (this.filePreviewKind() !== null) {
          this.filePreviewMediaLoading.set(true);
          this.previewRequest = this.fichierService.fetchBlob(full.id).subscribe({
            next: (blob) => {
              const objectUrl = URL.createObjectURL(previewBlob(blob, this.filePreviewKind() ?? 'image'));
              this.filePreviewObjectUrl = objectUrl;
              this.filePreviewMediaUrl.set(this.filePreviewKind() === 'pdf' ? this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl) : objectUrl);
              this.filePreviewMediaLoading.set(false);
            },
            error: () => {
              this.filePreviewMediaLoading.set(false);
              this.filePreviewMediaError.set(true);
              this.notifications.error("Impossible de charger l'aperçu de ce fichier.");
            },
          });
        }
      },
      error: () => {
        this.filePreviewLoading.set(false);
        this.notifications.error("Impossible de charger les informations de ce fichier.");
      },
    });
  }

  protected closeFilePreview(): void {
    this.previewRequest?.unsubscribe();
    this.previewRequest = null;
    this.filePreviewMediaLoading.set(false);
    this.filePreviewOpen.set(false);
    this.filePreviewFichier.set(null);
    this.revokeFilePreviewMediaUrl();
  }

  protected downloadPreviewFile(fichier: Fichier): void {
    this.fichierService.fetchBlob(fichier.id).subscribe((blob) => downloadBlob(blob, fichier.nomOriginal));
  }

  protected openLightbox(): void {
    const url = this.filePreviewMediaUrl();
    if (typeof url === 'string') {
      this.lightboxSrc.set(url);
      this.lightboxOpen.set(true);
    }
  }

  private revokeFilePreviewMediaUrl(): void {
    if (this.filePreviewObjectUrl) {
      URL.revokeObjectURL(this.filePreviewObjectUrl);
      this.filePreviewObjectUrl = null;
    }
    this.filePreviewMediaUrl.set(null);
    this.filePreviewMediaLoading.set(false);
    this.filePreviewMediaError.set(false);
  }

  // ---- "…" menu ----

  protected toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  protected downloadFacture(): void {
    this.downloadingInvoice.set(true);
    this.workflowService.downloadInvoice(this.dossier().id).subscribe({
      next: (blob) => {
        this.downloadingInvoice.set(false);
        downloadBlob(blob, `facture_${this.dossier().reference}.pdf`);
      },
      error: () => {
        this.downloadingInvoice.set(false);
        this.notifications.error('Impossible de générer la facture.');
      },
    });
  }

  protected onAssigned(updated: Dossier[]): void {
    if (updated[0]) this.dossierUpdated.emit(updated[0]);
  }

  protected onEtapeChanged(updated: Dossier[]): void {
    if (updated[0]) this.dossierUpdated.emit(updated[0]);
  }

  protected onDossierEdited(updated: Dossier): void {
    this.dossierUpdated.emit(updated);
  }

  protected onTitulaireRenseigne(): void {
    this.reload();
  }


  protected cancelDossier(): void {
    this.confirmDialog.confirm({ title: 'Annuler le dossier', message: `Annuler le dossier ${this.dossier().reference} ?`, danger: true }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.workflowService.cancel(this.dossier().id, this.dossier().updatedAt).subscribe({
        next: (updated) => this.dossierUpdated.emit(updated),
        error: () => this.notifications.error('Impossible d\'annuler ce dossier.'),
      });
    });
  }

  protected deleteDossier(): void {
    this.confirmDialog
      .confirm({ title: 'Supprimer le dossier', message: `Supprimer définitivement le dossier ${this.dossier().reference} ?`, danger: true })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        const id = this.dossier().id;
        this.dossierService.delete(id).subscribe({
          next: () => this.dossierDeleted.emit(id),
          error: (err: HttpErrorResponse) =>
            this.notifications.error(
              err.error?.message ?? 'Impossible de supprimer ce dossier — vérifiez qu\'il n\'a ni paiement ni dépense enregistrés.'
            ),
        });
      });
  }
}
