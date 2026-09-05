import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { DsSearchableSelectComponent, SearchableSelectOption } from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { DossierWorkflowService } from '../../dossiers/data/dossier-workflow.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { ProcessStep } from '../../../core/models/process-template/process-template.model';

/**
 * "Aller directement à une étape" (single dossier, from the "…" menu) and "Changer d'étape"
 * (group action bar, N dossiers) share this one modal — see plan doc "Politique
 * modales/drawers". Admin-only (hasFullAccess), same as dossier-detail.goToEtape().
 *
 * A bulk selection can mix dossiers on different process templates (4/3/4/9 steps each — see
 * plan doc §3) — the target étape list is restricted to steps whose *code* exists on every
 * selected dossier's own template, and submission is blocked with a clear message if that
 * intersection is empty, rather than silently applying a step that doesn't exist on some of the
 * selected dossiers.
 */
@Component({
  selector: 'app-change-etape-modal',
  imports: [ModalShellComponent, ReactiveFormsModule, DsSearchableSelectComponent],
  templateUrl: './change-etape-modal.component.html',
  styleUrl: './change-etape-modal.component.scss',
})
export class ChangeEtapeModalComponent {
  private readonly workflowService = inject(DossierWorkflowService);
  private readonly notifications = inject(NotificationService);

  readonly open = input(false);
  readonly dossiers = input<Dossier[]>([]);

  readonly closed = output<void>();
  readonly changed = output<Dossier[]>();

  protected readonly saving = signal(false);
  protected readonly selectedCodeControl = new FormControl<string | null>(null);

  protected readonly title = computed(() =>
    this.dossiers().length > 1 ? `Changer d'étape — ${this.dossiers().length} dossiers` : 'Aller directement à une étape'
  );

  /** Steps common (by code) to every selected dossier's own frozen étapes — empty when the
   * selection mixes process templates with no shared step code at all. */
  protected readonly commonSteps = computed<ProcessStep[]>(() => {
    const dossiers = this.dossiers();
    const [first, ...rest] = dossiers;
    if (!first?.processTemplate) {
      return [];
    }
    return [...first.processTemplate.etapes]
      .sort((a, b) => a.ordre - b.ordre)
      .filter((step) => rest.every((d) => d.processTemplate?.etapes.some((s) => s.code === step.code)));
  });

  /** A shared step code can be labeled differently per process template (e.g. "emission" reads
   * "Émission du duplicata" on one template, "Émission de la nouvelle carte grise" on another) —
   * show every distinct label found across the selection rather than only the first dossier's,
   * so the option doesn't silently misname what happens on the other dossiers. */
  protected readonly stepOptions = computed<SearchableSelectOption[]>(() => {
    const dossiers = this.dossiers();
    return this.commonSteps().map((step) => {
      const labels = new Set(
        dossiers.map((d) => d.processTemplate?.etapes.find((s) => s.code === step.code)?.label).filter((l): l is string => !!l)
      );
      return { id: step.code, label: [...labels].join(' / ') };
    });
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        this.selectedCodeControl.reset(null);
      }
    });
  }

  protected submit(): void {
    const code = this.selectedCodeControl.value;
    const dossiers = this.dossiers();
    if (!code || dossiers.length === 0) {
      return;
    }
    this.saving.set(true);
    forkJoin(dossiers.map((d) => this.workflowService.setEtape(d.id, code, d.updatedAt))).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.notifications.success(updated.length > 1 ? `${updated.length} dossiers déplacés.` : 'Dossier déplacé.');
        this.changed.emit(updated);
        this.closed.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.notifications.error(err.error?.message ?? "Le changement d'étape a échoué.");
      },
    });
  }
}
