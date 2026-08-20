import { Component, OnDestroy, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardSummary } from '../../../core/models/dashboard/dashboard.model';
import { ChecklistVisibilityService } from '../../../core/services/checklist-visibility.service';
import { WorkspaceProfileService } from '../../../core/services/workspace-profile.service';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

interface ChecklistItem {
  label: string;
  done: boolean;
  icon: string;
  /** Omitted for the synthetic "already done" item, which has no action to take. */
  route?: string;
}

/**
 * Admin-only "getting started" card — every item is derived from real data (see
 * DashboardController::summary()), never a manually-ticked checkbox. Hides itself once
 * everything is done; ChecklistVisibilityService lets the Help Center force it back open.
 */
@Component({
  selector: 'app-getting-started-checklist',
  imports: [RouterLink, DsCardComponent],
  templateUrl: './getting-started-checklist.component.html',
  styleUrl: './getting-started-checklist.component.scss',
})
export class GettingStartedChecklistComponent implements OnDestroy {
  private readonly checklistVisibility = inject(ChecklistVisibilityService);
  private readonly workspaceProfile = inject(WorkspaceProfileService);

  readonly summary = input.required<DashboardSummary>();

  protected readonly items = computed<ChecklistItem[]>(() => {
    const s = this.summary();
    return [
      // Goal-gradient effect: a real, always-true head start (you're logged in, so the
      // account genuinely exists) — not a fabricated "organization configured" credit,
      // which wouldn't reliably be true for every account.
      { label: 'Compte créé', done: true, icon: 'fas fa-user-check' },
      { label: 'Créer ou importer votre premier client', done: s.hasCreatedClient, icon: 'fas fa-users', route: '/clients/new' },
      { label: 'Créer ou importer votre premier véhicule', done: s.hasCreatedVehicle, icon: 'fas fa-car', route: '/vehicles/new' },
      { label: 'Créer votre premier dossier', done: s.hasCreatedDossier, icon: 'fas fa-folder-open', route: '/dossiers/new' },
      { label: 'Télécharger un modèle Excel d\'import', done: s.hasDownloadedTemplate, icon: 'fas fa-file-excel', route: '/admin/import-export' },
      { label: 'Configurer un type de document', done: s.hasDocumentType, icon: 'fas fa-file-alt', route: '/admin/document-types' },
      { label: 'Définir un tarif de base', done: s.hasTarifBase, icon: 'fas fa-tags', route: '/admin/tarifs' },
      { label: 'Consulter Statistiques et Analyse', done: s.hasUsedStatistics, icon: 'fas fa-chart-pie', route: '/statistiques' },
    ];
  });

  protected readonly allDone = computed(() => this.items().every((item) => item.done));
  /** Auto-hide at 8/8 (allDone) and manual dismiss (persisted per account) are independent —
   * both are overridden by the Help Center's temporary "reopen for this session" (forceShow). */
  protected readonly visible = computed(
    () => (!this.allDone() && !this.workspaceProfile.gettingStartedChecklistDismissed()) || this.checklistVisibility.forceShow()
  );

  protected readonly doneCount = computed(() => this.items().filter((item) => item.done).length);
  protected readonly totalCount = computed(() => this.items().length);
  protected readonly progressPercent = computed(() => Math.round((this.doneCount() / this.totalCount()) * 100));

  protected dismiss(): void {
    this.workspaceProfile.dismissGettingStartedChecklist().subscribe();
  }

  ngOnDestroy(): void {
    this.checklistVisibility.reset();
  }
}
