import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { DsSearchableSelectComponent, SearchableSelectOption } from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { DossierAssignmentService } from '../../admin/dossier-assignments/data/dossier-assignment.service';
import { DossierService } from '../../dossiers/data/dossier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { Dossier } from '../../../core/models/dossier/dossier.model';

/**
 * Assignation modal — used both for the single-dossier "Assigner" menu item and the group
 * action bar's bulk "Assigner" (see plan doc, admin-only per Décision 3: reuses
 * DossierAssignmentService.reassign(), the same validated mechanism as "Attribution des
 * dossiers", not DossierWorkflowService.assign() which has no server-side assignability check).
 * reassign() only returns a lightweight DossierAssignment summary, not a full Dossier — so on
 * success this re-fetches each affected dossier to hand the caller back the exact same shape the
 * Poste de travail list already renders, ready to patch in place.
 */
@Component({
  selector: 'app-assign-dossier-modal',
  imports: [ModalShellComponent, ReactiveFormsModule, DsSearchableSelectComponent],
  templateUrl: './assign-dossier-modal.component.html',
  styleUrl: './assign-dossier-modal.component.scss',
})
export class AssignDossierModalComponent {
  private readonly assignmentService = inject(DossierAssignmentService);
  private readonly dossierService = inject(DossierService);
  private readonly notifications = inject(NotificationService);
  private readonly authService = inject(AuthService);

  readonly open = input(false);
  readonly dossierIds = input<number[]>([]);

  readonly closed = output<void>();
  readonly assigned = output<Dossier[]>();

  protected readonly saving = signal(false);
  protected readonly userIdControl = new FormControl<number | null>(null);
  protected readonly userOptions = signal<SearchableSelectOption[]>([]);

  protected readonly title = computed(() =>
    this.dossierIds().length > 1 ? `Assigner ${this.dossierIds().length} dossiers` : 'Assigner ce dossier'
  );

  private usersRequested = false;

  constructor() {
    // Reset the selection every time the modal (re)opens, whether the host keeps this component
    // permanently mounted or recreates it — never carry a stale pick from a previous open.
    effect(() => {
      if (this.open()) {
        this.userIdControl.reset(null);
        this.loadUsersOnce();
      }
    });
  }

  /** This component is mounted permanently (here, in the page's bulk bar and in every
   * dossier-detail-content), so fetching in the constructor ran GET the assignee list for every
   * Poste de travail visitor and every selection. Loaded on first open instead. The endpoint is
   * dossiers:assign-gated (see DossierAssignmentController::assignees()) — skipped for a user who could never
   * open this modal anyway, and caught regardless so a transient failure doesn't leave an
   * unhandled rejection in the console. */
  private loadUsersOnce(): void {
    if (this.usersRequested) return;
    if (!this.authService.hasPermission(Permission.DossierAssign) && !this.authService.isFullAccess) return;
    this.usersRequested = true;
    this.assignmentService
      .assignees()
      .pipe(catchError(() => of({ data: [] as { id: number; name: string }[] })))
      .subscribe((response) => {
        // The real assignability rule (is_active && dossiers:write) is enforced server-side by reassign().
        this.userOptions.set(response.data.map((u) => ({ id: u.id, label: u.name })));
      });
  }

  protected submit(): void {
    const userId = this.userIdControl.value;
    const ids = this.dossierIds();
    if (!userId || ids.length === 0) {
      return;
    }
    this.saving.set(true);
    forkJoin(ids.map((id) => this.assignmentService.reassign(id, userId)))
      .pipe(switchMap(() => forkJoin(ids.map((id) => this.dossierService.get(id)))))
      .subscribe({
        next: (dossiers) => {
          this.saving.set(false);
          this.notifications.success(ids.length > 1 ? `${ids.length} dossiers assignés.` : 'Dossier assigné.');
          this.assigned.emit(dossiers);
          this.closed.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.notifications.error(err.error?.message ?? "L'assignation a échoué.");
        },
      });
  }
}
