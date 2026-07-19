import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { DossierService } from '../data/dossier.service';
import { DossierWorkflowService } from '../data/dossier-workflow.service';
import { ClientService } from '../../clients/data/client.service';
import { VehicleService } from '../../vehicles/data/vehicle.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { TarifResolutionService } from '../../tarifs/data/tarif-resolution.service';
import { FichierService } from '../../fichiers/data/fichier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RecentSelectionService } from '../../../core/services/recent-selection.service';
import { Client } from '../../../core/models/client/client.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { DossierType, ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { TarifResolutionSpecifique } from '../../../core/models/tarif/tarif-resolution.model';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { formatFcfa } from '../../../core/utils/currency.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { FilePickerDrawerComponent } from '../../../shared';

const DOSSIER_TYPE_LABELS: Record<DossierType, string> = {
  [DossierType.CarteGrise]: 'Carte grise',
  [DossierType.Immatriculation]: 'Immatriculation',
  [DossierType.ChangementTitulaire]: 'Changement de titulaire',
};

@Component({
  selector: 'app-dossier-form',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DsCardComponent, DsBadgeComponent, FilePickerDrawerComponent],
  templateUrl: './dossier-form.component.html',
  styleUrl: './dossier-form.component.scss',
})
export class DossierFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dossierService = inject(DossierService);
  private readonly workflowService = inject(DossierWorkflowService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly tarifResolutionService = inject(TarifResolutionService);
  private readonly fichierService = inject(FichierService);
  private readonly notifications = inject(NotificationService);
  private readonly recentSelection = inject(RecentSelectionService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly clients = signal<Client[]>([]);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly vehiclesLoading = signal(false);
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  protected readonly documentTypes = signal<DocumentType[]>([]);
  protected readonly selectedTemplate = signal<ProcessTemplate | null>(null);
  protected readonly montantBase = signal<number | null>(null);
  protected readonly tarifSpecifique = signal<TarifResolutionSpecifique | null>(null);
  protected readonly resolvingTarif = signal(false);
  protected readonly formatFcfa = formatFcfa;
  protected readonly prefilledClientId = signal<number | null>(null);

  /**
   * "Choisir un fichier existant" per pièce requise (plan Bloc 3/8) — one
   * optional preselected library file per documentTypeId, attached in a
   * chain right after dossier creation so it can be born with pieces
   * already provided, without any upload.
   */
  protected readonly preselectedFiles = signal<Map<number, Fichier>>(new Map());
  protected readonly pickerOpen = signal(false);
  protected readonly pickerFiles = signal<Fichier[]>([]);
  protected readonly pickerMeta = signal<PaginationMeta | null>(null);
  protected readonly pickerLoading = signal(false);
  protected readonly pickerSearch = signal('');
  private pickerTargetDocumentTypeId: number | null = null;

  protected readonly form = this.fb.group({
    clientId: this.fb.control<number | null>(null, Validators.required),
    vehicleId: this.fb.control<number | null>(null, Validators.required),
    processTemplateId: this.fb.control<number | null>(null, Validators.required),
    prix: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
  });

  ngOnInit(): void {
    this.clientService.list({ per_page: 100 }).subscribe((response) => {
      this.clients.set(response.data);

      // Smart default: re-select the last client picked on this browser, if they still
      // exist — saves a click for the common case of creating several dossiers in a row
      // for the same client. Never auto-selected server-side, never sent anywhere.
      const recentClientId = this.recentSelection.getRecentClientId();
      if (recentClientId && response.data.some((c) => c.id === recentClientId)) {
        this.form.controls.clientId.setValue(recentClientId);
        this.prefilledClientId.set(recentClientId);
      }
    });
    this.processTemplateService.listSortedByUsage({ per_page: 100 }).subscribe((templates) => this.processTemplates.set(templates));
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => this.documentTypes.set(response.data));

    this.form.controls.clientId.valueChanges.subscribe((clientId) => {
      this.form.controls.vehicleId.setValue(null);
      this.vehicles.set([]);
      // Preselected files are scoped to the previous client's library — stale once the client changes.
      this.preselectedFiles.set(new Map());
      if (clientId) {
        this.vehiclesLoading.set(true);
        this.vehicleService
          .list({ client_id: clientId, per_page: 100 })
          .subscribe({
            next: (response) => {
              this.vehicles.set(response.data);
              this.vehiclesLoading.set(false);
              // Smart default: a single vehicle for this client is almost certainly the
              // one being registered — pre-select it, but leave it fully editable.
              if (response.data.length === 1) {
                this.form.controls.vehicleId.setValue(response.data[0].id);
              }
            },
            error: () => this.vehiclesLoading.set(false),
          });
      }
      this.resolveTarif();
    });

    this.form.controls.processTemplateId.valueChanges.subscribe((id) => {
      // Native <select> change events hand back the option's DOM value as a string
      // (e.g. "3"), not the numeric FormControl value — coerce before comparing.
      const numericId = id === null ? null : Number(id);
      this.selectedTemplate.set(this.processTemplates().find((t) => t.id === numericId) ?? null);
      this.resolveTarif();
    });
  }

  /**
   * Preview only — CreateDossierAction re-resolves the same rates server-side at
   * submit time. Skips overwriting `prix` once the admin has edited it by hand
   * (control.dirty is only set by user interaction, never by our own setValue calls).
   */
  private resolveTarif(): void {
    const clientId = this.form.controls.clientId.value;
    const processTemplateId = this.form.controls.processTemplateId.value;

    if (!clientId || !processTemplateId) {
      this.montantBase.set(null);
      this.tarifSpecifique.set(null);
      return;
    }

    this.resolvingTarif.set(true);
    this.tarifResolutionService.resolve(Number(clientId), Number(processTemplateId)).subscribe({
      next: (resolution) => {
        this.montantBase.set(resolution.montantBase);
        this.tarifSpecifique.set(resolution.tarifSpecifique);
        if (!this.form.controls.prix.dirty) {
          const suggested = resolution.tarifSpecifique?.montant ?? resolution.montantBase;
          this.form.controls.prix.setValue(suggested ?? null);
        }
        this.resolvingTarif.set(false);
      },
      error: () => this.resolvingTarif.set(false),
    });
  }

  protected dossierTypeLabel(type: DossierType): string {
    return DOSSIER_TYPE_LABELS[type] ?? type;
  }

  protected documentTypeLabel(documentTypeId: number): string {
    return this.documentTypes().find((d) => d.id === documentTypeId)?.label ?? `#${documentTypeId}`;
  }

  protected totalDelaiJours(template: ProcessTemplate): number {
    return template.etapes.reduce((sum, e) => sum + (e.delaiJours ?? 0), 0);
  }

  /** Anchoring reference point — flags only the single top entry (list is already sorted
   * by usage), and only when it has genuinely been used at least once. */
  protected isMostUsedTemplate(template: ProcessTemplate): boolean {
    const top = this.processTemplates()[0];
    return !!top && top.id === template.id && (top.dossiersCount ?? 0) > 0;
  }

  protected preselectedFor(documentTypeId: number): Fichier | undefined {
    return this.preselectedFiles().get(documentTypeId);
  }

  protected openPicker(documentTypeId: number): void {
    if (!this.form.controls.clientId.value) {
      return;
    }
    this.pickerTargetDocumentTypeId = documentTypeId;
    this.pickerSearch.set('');
    this.pickerOpen.set(true);
    this.loadPickerFiles(1);
  }

  protected closePicker(): void {
    this.pickerOpen.set(false);
    this.pickerTargetDocumentTypeId = null;
  }

  protected onPickerSearch(value: string): void {
    this.pickerSearch.set(value);
    this.loadPickerFiles(1);
  }

  protected onPickerPageChange(page: number): void {
    this.loadPickerFiles(page);
  }

  protected onFilePicked(fichier: Fichier): void {
    const documentTypeId = this.pickerTargetDocumentTypeId;
    if (documentTypeId === null) {
      return;
    }
    this.preselectedFiles.update((map) => {
      const next = new Map(map);
      next.set(documentTypeId, fichier);
      return next;
    });
    this.closePicker();
  }

  protected removePreselected(documentTypeId: number): void {
    this.preselectedFiles.update((map) => {
      const next = new Map(map);
      next.delete(documentTypeId);
      return next;
    });
  }

  private loadPickerFiles(page: number): void {
    const clientId = this.form.controls.clientId.value;
    if (!clientId) {
      return;
    }
    this.pickerLoading.set(true);
    // Scoped to the client only, not document_type_id: that filter only matches files
    // already USED on that document type elsewhere, which would hide a freshly
    // uploaded, not-yet-categorized file — exactly the file most likely to be reused here.
    this.fichierService
      .list({ client_id: clientId, search: this.pickerSearch(), page })
      .subscribe((response) => {
        this.pickerFiles.set(response.data);
        this.pickerMeta.set(response.meta);
        this.pickerLoading.set(false);
      });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.dossierService
      .createOne({
        clientId: raw.clientId!,
        vehicleId: raw.vehicleId!,
        processTemplateId: raw.processTemplateId!,
        prix: raw.prix,
      })
      .subscribe({
        next: (dossier) => {
          this.recentSelection.setRecentClientId(raw.clientId!);
          this.attachPreselectedFiles(dossier.id, dossier.documents).subscribe(() => {
            this.notifications.success('Dossier créé.');
            this.router.navigate(['/dossiers', dossier.id]);
          });
        },
        error: () => this.saving.set(false),
      });
  }

  /** Chains an attachDocument call per preselected slot — a pre-filled dossier is born with those pieces already provided, no upload involved (plan Bloc 3/8). */
  private attachPreselectedFiles(dossierId: number, documents: { id: number; documentTypeId: number }[]): Observable<unknown> {
    const preselected = this.preselectedFiles();
    const calls = documents
      .filter((doc) => preselected.has(doc.documentTypeId))
      .map((doc) => this.workflowService.attachDocument(dossierId, doc.id, preselected.get(doc.documentTypeId)!.id));

    return calls.length > 0 ? forkJoin(calls) : of(null);
  }
}
