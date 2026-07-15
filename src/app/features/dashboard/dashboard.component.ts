import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { DashboardService } from './data/dashboard.service';
import { DashboardSummary } from '../../core/models/dashboard/dashboard.model';
import { Dossier } from '../../core/models/dossier/dossier.model';
import { EntityViewItem } from '../../core/models/entity-view-item.model';
import { DOSSIER_STATUS_LABELS } from '../../core/config/route-data.types';
import { dossierStatusVariant } from '../../core/utils/status-variant.util';
import { DsCardComponent } from '../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../design-system/ui/ds-badge/ds-badge.component';
import { AuthService } from '../../core/services/auth.service';
import { DASHBOARD_WIDGET_CATALOG, WorkspaceProfileService } from '../../core/services/workspace-profile.service';
import { GettingStartedChecklistComponent } from './getting-started-checklist/getting-started-checklist.component';
import { PreviewDrawerComponent, SparklineComponent, SparklinePoint } from '../../shared';
import { environment } from '../../../environments/environment';

type WidgetGroup = { type: 'kpi-row'; keys: string[] } | { type: 'section'; key: string };

@Component({
  selector: 'app-dashboard',
  imports: [
    RouterLink,
    DsCardComponent,
    DsBadgeComponent,
    GettingStartedChecklistComponent,
    PreviewDrawerComponent,
    SparklineComponent,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  protected readonly workspaceProfile = inject(WorkspaceProfileService);
  private readonly dashboardService = inject(DashboardService);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly loading = signal(true);

  protected readonly customizeOpen = signal(false);
  protected readonly catalog = DASHBOARD_WIDGET_CATALOG.filter((w) => !w.requiresFullAccess || this.authService.isFullAccess);

  protected readonly visibleWidgets = computed(() => this.workspaceProfile.effectiveWidgets());
  protected readonly availableWidgets = computed(() => this.catalog.filter((w) => !this.visibleWidgets().includes(w.key)));

  /** "Volume de dossiers" and "Reprendre où j'en étais" have their own data outside DashboardSummary
   * (a separate sparkline series, a separate per-user recent-items list) — fetched lazily, only
   * once, only when their widget is actually visible, not on every dashboard load. */
  protected readonly dossierVolumePoints = signal<SparklinePoint[]>([]);
  protected readonly recentItems = signal<EntityViewItem[]>([]);
  private dossierVolumeFetched = false;
  private recentItemsFetched = false;

  /** Groups consecutive same-category widgets (without ever changing their relative order) so
   * a lone KPI card can stretch to fill its row instead of leaving an empty CSS grid cell next
   * to it when a full-width section widget immediately follows it. */
  protected readonly widgetGroups = computed<WidgetGroup[]>(() => {
    const groups: WidgetGroup[] = [];
    for (const key of this.visibleWidgets()) {
      const category = this.catalog.find((w) => w.key === key)?.category;
      if (category === 'section') {
        groups.push({ type: 'section', key });
        continue;
      }
      const last = groups[groups.length - 1];
      if (last?.type === 'kpi-row') {
        last.keys.push(key);
      } else {
        groups.push({ type: 'kpi-row', keys: [key] });
      }
    }
    return groups;
  });

  protected widgetLabel(key: string): string {
    return this.catalog.find((w) => w.key === key)?.label ?? key;
  }

  protected onWidgetDrop(event: CdkDragDrop<string[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const widgets = [...this.visibleWidgets()];
    moveItemInArray(widgets, event.previousIndex, event.currentIndex);
    this.workspaceProfile.updateWidgets(widgets).subscribe();
  }

  protected addWidget(key: string): void {
    this.workspaceProfile.updateWidgets([...this.visibleWidgets(), key]).subscribe();
    this.fetchDossierVolumeIfNeeded(key);
    this.fetchRecentItemsIfNeeded(key);
  }

  protected removeWidget(key: string): void {
    this.workspaceProfile.updateWidgets(this.visibleWidgets().filter((w) => w !== key)).subscribe();
  }

  protected resetLayout(): void {
    this.workspaceProfile.resetDashboardLayout().subscribe();
  }

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe((summary) => {
      this.summary.set(summary);
      this.loading.set(false);
    });
    this.fetchDossierVolumeIfNeeded();
    this.fetchRecentItemsIfNeeded();
  }

  /** Only fetches once, and only if the widget is (or was just made) visible — no point
   * loading a series/list nobody removed but also nobody added back. */
  private fetchDossierVolumeIfNeeded(justAddedKey?: string): void {
    if (this.dossierVolumeFetched || (justAddedKey ?? this.visibleWidgets().find((k) => k === 'dossierVolume')) !== 'dossierVolume') {
      return;
    }
    this.dossierVolumeFetched = true;
    this.dashboardService.dossiersDailyCounts().subscribe((points) => this.dossierVolumePoints.set(points));
  }

  private fetchRecentItemsIfNeeded(justAddedKey?: string): void {
    if (this.recentItemsFetched || (justAddedKey ?? this.visibleWidgets().find((k) => k === 'recentItems')) !== 'recentItems') {
      return;
    }
    this.recentItemsFetched = true;
    this.http
      .get<{ items: EntityViewItem[] }>(`${this.apiUrl}/command-palette/recent-items`)
      .subscribe((response) => this.recentItems.set(response.items));
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected readonly statusVariant = dossierStatusVariant;

  protected clientName(dossier: Dossier): string {
    return dossier.client?.displayName ?? `Client #${dossier.clientId}`;
  }

  protected vehiclePlate(dossier: Dossier): string {
    return dossier.vehicle?.immatriculation ?? `Véhicule #${dossier.vehicleId}`;
  }

  protected processTemplateLabel(dossier: Dossier): string {
    return dossier.processTemplate?.label ?? 'Dossier';
  }

  protected daysSince(isoDate: string): number {
    const ms = Date.now() - new Date(isoDate).getTime();
    return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
  }

  /** IKEA effect follow-through: the priority modules picked in the one-time welcome
   * setup (see WelcomeSetupComponent) lightly highlight the matching KPI card here. */
  protected isPriorityModule(key: string): boolean {
    return this.workspaceProfile.priorities().includes(key);
  }

  protected maxCount(summary: DashboardSummary): number {
    return Math.max(1, ...summary.dossiersByStatus.map((s) => s.count));
  }

  protected todaysActionIcon(type: string): string {
    return (
      { 'dossier-bloque': 'fas fa-hourglass-half', 'tarif-a-revoir': 'fas fa-tags', 'document-manquant': 'fas fa-file-circle-exclamation' }[
        type
      ] ?? 'fas fa-circle-exclamation'
    );
  }

  protected maxAgentCount(workload: { count: number }[]): number {
    return Math.max(1, ...workload.map((w) => w.count));
  }

  protected totalCount(summary: DashboardSummary): number {
    return Math.max(1, summary.dossiersByStatus.reduce((sum, s) => sum + s.count, 0));
  }
}
