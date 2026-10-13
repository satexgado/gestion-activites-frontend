import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { DossierWorkflowService } from '../../dossiers/data/dossier-workflow.service';
import { PaiementService } from '../../dossiers/data/paiement.service';
import { FichierService } from '../../fichiers/data/fichier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { DocumentStatus } from '../../../core/models/dossier/dossier.model';
import {
  ActionQueueId,
  ActionQueueItem,
  ActionQueueMissingDocument,
  ActionQueueValidateDocument,
} from '../../../core/models/dossier/action-queue.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { FileUploadComponent, FileUploadValue } from '../../../shared/ui/file-upload/file-upload.component';
import { FilePickerDrawerComponent } from '../../../shared/ui/file-picker-drawer/file-picker-drawer.component';
import { FichierInlinePreviewComponent } from '../../../shared/ui/fichier-inline-preview/fichier-inline-preview.component';
import { buildAcceptAttribute, DEFAULT_UPLOAD_MAX_SIZE_MO } from '../../../core/utils/file-accept.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { daysSince } from '../../../core/utils/dossier-row-view.util';

import { PRIMARY_ACTION_LABELS } from './action-labels';

const today = (): string => new Date().toISOString().slice(0, 10);

/**
 * The "Enchaîner" panel of the Par action mode: the inline action for the current item of the
 * selected queue. Every action calls the same endpoints, with the same gates, validations and
 * messages as the Par dossier detail (dossier-detail-content / paiements-card) — nothing new
 * business-wise. On success it emits `completed` and the workstation moves on to the next item.
 */
@Component({
  selector: 'app-action-focus',
  imports: [ReactiveFormsModule, FileUploadComponent, FilePickerDrawerComponent, FichierInlinePreviewComponent],
  templateUrl: './action-focus.component.html',
  styleUrl: './action-focus.component.scss',
})
export class ActionFocusComponent {
  private readonly workflow = inject(DossierWorkflowService);
  private readonly paiementService = inject(PaiementService);
  private readonly fichierService = inject(FichierService);
  private readonly notifications = inject(NotificationService);

  readonly queue = input.required<ActionQueueId>();
  readonly item = input.required<ActionQueueItem>();

  /** The action was performed — move on. */
  readonly completed = output<void>();
  /** "Passer" — leave this item for later. */
  readonly skip = output<void>();
  /** The dossier changed under us (HTTP 409) — the host reloads the queue. */
  readonly conflict = output<void>();

  protected readonly busy = signal(false);
  protected readonly formatFcfa = formatFcfa;

  protected readonly validateDoc = computed(() => this.item().document as ActionQueueValidateDocument | undefined);
  protected readonly missingDoc = computed(() => this.item().document as ActionQueueMissingDocument | undefined);

  protected readonly deposeDepuis = computed(() => {
    const days = daysSince(this.validateDoc()?.uploadedAt);
    return days === 0 ? "aujourd'hui" : days === 1 ? 'hier' : `il y a ${days} jours`;
  });

  // ---- Valider / rejeter ----
  protected readonly rejectOpen = signal(false);
  protected readonly rejectMotif = signal('');

  // ---- Ajouter une pièce ----
  protected readonly fileControl = new FormControl<FileUploadValue | null>(null);
  private readonly fileValue = toSignal(this.fileControl.valueChanges, { initialValue: null });
  protected readonly accept = computed(() => buildAcceptAttribute(this.missingDoc()?.extensionsAutorisees));
  protected readonly maxSizeMo = computed(() => this.missingDoc()?.tailleMaxMo ?? DEFAULT_UPLOAD_MAX_SIZE_MO);
  protected readonly pickerOpen = signal(false);
  protected readonly pickerFiles = signal<Fichier[]>([]);
  protected readonly pickerMeta = signal<PaginationMeta | null>(null);
  protected readonly pickerLoading = signal(false);
  protected readonly pickerSearch = signal('');

  // ---- Confirmer le prix ----
  protected readonly prixText = signal('');
  protected readonly prixValue = computed(() => this.parseAmount(this.prixText()));
  protected readonly prixError = computed(() => {
    const value = this.prixValue();
    const totalPaye = this.item().prix?.totalPaye ?? 0;
    if (value === null) return this.prixText().trim() === '' ? null : 'Montant invalide.';
    if (value < 0) return 'Montant requis (0 ou plus).';
    if (value < totalPaye) return `Le prix ne peut pas être inférieur au montant déjà payé (${formatFcfa(totalPaye)}).`;
    return null;
  });

  // ---- Enregistrer un paiement ----
  protected readonly montantText = signal('');
  protected readonly datePaiement = signal(today());
  protected readonly note = signal('');
  protected readonly montantValue = computed(() => this.parseAmount(this.montantText()));
  protected readonly montantError = computed(() => {
    const value = this.montantValue();
    if (value === null) return this.montantText().trim() === '' ? null : 'Montant invalide.';
    if (value < 0.01) return 'Le montant doit être supérieur à 0.';
    const max = this.item().paiement?.resteDue;
    return max !== undefined && value > max ? `Ce paiement dépasserait le reste dû (${formatFcfa(max)}).` : null;
  });

  protected readonly etapeCible = computed(() => this.item().dossier.etapeSuivante?.label ?? 'Finalisation');

  /** What the primary button does right now, and whether it can run. */
  protected readonly canRunPrimary = computed(() => {
    if (this.busy()) return false;
    switch (this.queue()) {
      case 'valider_pieces':
        return true;
      case 'ajouter_pieces':
        return this.fileValue() !== null;
      case 'confirmer_prix':
        return this.prixValue() !== null && this.prixError() === null;
      case 'enregistrer_paiement':
        return this.montantValue() !== null && this.montantError() === null && this.datePaiement() !== '';
      case 'etape_suivante':
        return true;
    }
  });

  protected readonly primaryLabel = computed(() => PRIMARY_ACTION_LABELS[this.queue()]);

  constructor() {
    // A new item always starts from a clean slate — never carry a typed amount or a chosen file over.
    effect(() => {
      this.item();
      this.rejectOpen.set(false);
      this.rejectMotif.set('');
      this.fileControl.reset(null);
      this.prixText.set('');
      this.montantText.set('');
      this.datePaiement.set(today());
      this.note.set('');
      this.pickerOpen.set(false);
      this.busy.set(false);
    });
  }

  /** Runs the main action of the current queue (Enter shortcut and the primary button). */
  primary(): void {
    if (!this.canRunPrimary()) return;
    switch (this.queue()) {
      case 'valider_pieces':
        return this.validate();
      case 'ajouter_pieces':
        return this.upload();
      case 'confirmer_prix':
        return this.confirmPrix();
      case 'enregistrer_paiement':
        return this.recordPaiement();
      case 'etape_suivante':
        return this.advance();
    }
  }

  private parseAmount(text: string): number | null {
    const normalized = text.replace(/\s/g, '').replace(',', '.');
    if (normalized === '') return null;
    const value = Number(normalized);
    return Number.isFinite(value) ? value : null;
  }

  private run<T>(request: Observable<T>, successMessage: string, errorMessage: string): void {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.notifications.success(successMessage);
        this.completed.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.notifications.error(err.error?.message ?? errorMessage);
        if (err.status === 409) {
          this.conflict.emit();
        }
      },
    });
  }

  // ---- Valider / rejeter ----

  protected validate(): void {
    const doc = this.validateDoc();
    if (!doc) return;
    this.run(this.workflow.validateDocument(this.item().dossier.id, doc.id, DocumentStatus.Valide), 'Pièce validée.', 'Impossible de valider cette pièce.');
  }

  protected submitReject(): void {
    const doc = this.validateDoc();
    if (!doc || this.busy()) return;
    const motif = this.rejectMotif().trim();
    this.run(
      this.workflow.validateDocument(this.item().dossier.id, doc.id, DocumentStatus.Rejete, motif || undefined),
      'Pièce rejetée.',
      'Impossible de rejeter cette pièce.'
    );
  }

  // ---- Ajouter une pièce ----

  protected upload(): void {
    const doc = this.missingDoc();
    const value = this.fileControl.value;
    if (!doc || !value) return;
    this.run(this.workflow.uploadDocument(this.item().dossier.id, doc.id, value.file), 'Fichier envoyé.', "Impossible d'envoyer ce fichier.");
  }

  protected openPicker(): void {
    this.pickerSearch.set('');
    this.pickerOpen.set(true);
    this.loadPickerFiles(1);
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
    this.fichierService.list({ client_id: this.item().dossier.clientId, search: this.pickerSearch(), page }).subscribe({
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
    const doc = this.missingDoc();
    if (!doc) return;
    this.pickerOpen.set(false);
    this.run(this.workflow.attachDocument(this.item().dossier.id, doc.id, fichier.id), 'Fichier rattaché.', 'Impossible de rattacher ce fichier.');
  }

  // ---- Confirmer le prix ----

  protected confirmPrix(): void {
    const prix = this.prixValue();
    if (prix === null || this.prixError() !== null) return;
    const dossier = this.item().dossier;
    this.run(this.workflow.confirmPrix(dossier.id, prix, dossier.updatedAt), 'Prix confirmé.', 'Impossible de confirmer ce prix.');
  }

  // ---- Enregistrer un paiement ----

  protected recordPaiement(): void {
    const montant = this.montantValue();
    if (montant === null || this.montantError() !== null || !this.datePaiement()) return;
    this.run(
      this.paiementService.create(this.item().dossier.id, { montant, datePaiement: this.datePaiement(), note: this.note().trim() || null }),
      'Paiement enregistré.',
      "Impossible d'enregistrer ce paiement."
    );
  }

  // ---- Passer à l'étape suivante ----

  protected advance(): void {
    const dossier = this.item().dossier;
    this.run(this.workflow.advance(dossier.id, dossier.updatedAt), "Dossier avancé à l'étape suivante.", "Impossible de passer à l'étape suivante.");
  }
}
