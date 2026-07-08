import { Component, OnInit, inject, signal } from '@angular/core';
import { FormArray, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { ProcessTemplateService } from '../data/process-template.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  DossierType,
  ProcessStep,
  ProcessTemplate,
  TemplateDocumentRequirement,
} from '../../../core/models/process-template/process-template.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

const DOSSIER_TYPE_LABELS: Record<DossierType, string> = {
  [DossierType.CarteGrise]: 'Carte grise',
  [DossierType.Immatriculation]: 'Immatriculation',
  [DossierType.ChangementTitulaire]: 'Changement de titulaire',
};

@Component({
  selector: 'app-process-template-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent, CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './process-template-form.component.html',
  styleUrl: './process-template-form.component.scss',
})
export class ProcessTemplateFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly documentTypes = signal<DocumentType[]>([]);
  protected readonly dossierTypes = Object.values(DossierType);

  protected readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    label: ['', [Validators.required, Validators.maxLength(255)]],
    dossierType: this.fb.control<DossierType | ''>('', Validators.required),
    actif: [true],
    etapes: this.fb.array<FormGroup>([]),
    documentsRequis: this.fb.array<FormGroup>([]),
  });

  ngOnInit(): void {
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => this.documentTypes.set(response.data));

    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');

      if (!idParam) {
        this.editingId.set(null);
        this.resetForm();
        this.addEtape();
        return;
      }

      const id = Number(idParam);
      this.editingId.set(id);
      this.processTemplateService.get(id).subscribe((template) => this.patchForm(template));
    });
  }

  protected get etapesArray(): FormArray<FormGroup> {
    return this.form.controls.etapes;
  }

  protected get documentsRequisArray(): FormArray<FormGroup> {
    return this.form.controls.documentsRequis;
  }

  protected dossierTypeLabel(type: DossierType): string {
    return DOSSIER_TYPE_LABELS[type] ?? type;
  }

  protected toggleActif(): void {
    this.form.controls.actif.setValue(!this.form.controls.actif.value);
  }

  protected addEtape(): void {
    this.etapesArray.push(this.buildEtapeGroup());
  }

  protected removeEtape(index: number): void {
    this.etapesArray.removeAt(index);
  }

  protected moveEtapeUp(index: number): void {
    if (index === 0) {
      return;
    }
    const control = this.etapesArray.at(index);
    this.etapesArray.removeAt(index);
    this.etapesArray.insert(index - 1, control);
  }

  protected moveEtapeDown(index: number): void {
    if (index === this.etapesArray.length - 1) {
      return;
    }
    const control = this.etapesArray.at(index);
    this.etapesArray.removeAt(index);
    this.etapesArray.insert(index + 1, control);
  }

  /** Drag-reorder: same remove-then-insert approach as moveEtapeUp/moveEtapeDown, just triggered by a drop event instead of a button click. */
  protected onEtapeDrop(event: CdkDragDrop<FormGroup[]>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }
    const control = this.etapesArray.at(event.previousIndex);
    this.etapesArray.removeAt(event.previousIndex);
    this.etapesArray.insert(event.currentIndex, control);
  }

  protected addDocumentRequirement(): void {
    this.documentsRequisArray.push(this.buildRequirementGroup());
  }

  protected removeDocumentRequirement(index: number): void {
    this.documentsRequisArray.removeAt(index);
  }

  /** Explicit toggle (rather than relying on native label-click-forwards-to-hidden-checkbox
   * behavior, which is inconsistent) so the badge is reliably clickable anywhere on its surface. */
  protected toggleObligatoire(index: number): void {
    const control = this.documentsRequisArray.at(index).controls['obligatoire'];
    control.setValue(!control.value);
  }

  protected submit(): void {
    if (this.form.invalid || this.etapesArray.length === 0) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: Partial<ProcessTemplate> = {
      code: raw.code,
      label: raw.label,
      dossierType: raw.dossierType as DossierType,
      actif: raw.actif,
      etapes: raw.etapes.map((step, index) => ({
        ordre: index + 1,
        code: step['code'],
        label: step['label'],
        description: step['description'] || undefined,
        delaiJours: step['delaiJours'] ?? undefined,
      })),
      documentsRequis: raw.documentsRequis.map((req) => ({
        documentTypeId: Number(req['documentTypeId']),
        obligatoire: req['obligatoire'],
        etapeCode: req['etapeCode'] || undefined,
      })),
    };

    this.saving.set(true);
    const id = this.editingId();
    const request = id
      ? this.processTemplateService.updateOne(id, payload)
      : this.processTemplateService.createOne(payload);

    request.subscribe({
      next: () => {
        this.notifications.success(id ? 'Modèle modifié.' : 'Modèle créé.');
        this.router.navigate(['/admin/process-templates']);
      },
      error: () => this.saving.set(false),
    });
  }

  private buildEtapeGroup(step?: ProcessStep): FormGroup {
    return this.fb.group({
      code: [step?.code ?? '', Validators.required],
      label: [step?.label ?? '', Validators.required],
      description: [step?.description ?? ''],
      delaiJours: this.fb.control<number | null>(step?.delaiJours ?? null),
    });
  }

  private buildRequirementGroup(req?: TemplateDocumentRequirement): FormGroup {
    return this.fb.group({
      documentTypeId: this.fb.control<number | null>(req?.documentTypeId ?? null, Validators.required),
      obligatoire: [req?.obligatoire ?? true],
      etapeCode: [req?.etapeCode ?? ''],
    });
  }

  private resetForm(): void {
    this.form.reset({ code: '', label: '', dossierType: '', actif: true });
    this.etapesArray.clear();
    this.documentsRequisArray.clear();
  }

  private patchForm(template: ProcessTemplate): void {
    this.form.patchValue({
      code: template.code,
      label: template.label,
      dossierType: template.dossierType,
      actif: template.actif,
    });

    this.etapesArray.clear();
    [...template.etapes]
      .sort((a, b) => a.ordre - b.ordre)
      .forEach((step) => this.etapesArray.push(this.buildEtapeGroup(step)));

    this.documentsRequisArray.clear();
    template.documentsRequis.forEach((req) => this.documentsRequisArray.push(this.buildRequirementGroup(req)));
  }
}
