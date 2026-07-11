import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ChartBuilderComponent, ChartRendererComponent, EmptyStateComponent } from '../../../shared';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { DossierAnalyticsService } from '../data/dossier-analytics.service';
import { ChartFilterTypeConfig, ChartFormData, ChartOption, ChartSeries, ChartType } from '../../../core/models/common/chart.model';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { DossierStatus } from '../../../core/models/dossier/dossier.model';
import { NotificationService } from '../../../core/services/notification.service';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

const MONTHS: ChartOption[] = [
  { value: '1', label: 'Janvier' },
  { value: '2', label: 'Février' },
  { value: '3', label: 'Mars' },
  { value: '4', label: 'Avril' },
  { value: '5', label: 'Mai' },
  { value: '6', label: 'Juin' },
  { value: '7', label: 'Juillet' },
  { value: '8', label: 'Août' },
  { value: '9', label: 'Septembre' },
  { value: '10', label: 'Octobre' },
  { value: '11', label: 'Novembre' },
  { value: '12', label: 'Décembre' },
];

/**
 * Demo consumer of the generic chart-builder/chart-renderer module — proves
 * the port works end-to-end with a real AutoSuivi use case (dossier counts
 * by year/month/status/process-template). "Responsable" (assignee) is a 5th
 * dimension the backend already supports, but it's deliberately left out of
 * this page's vocabulary: resolving its option list requires AdminUserService
 * (`/admin/users`), which is gated by full-access only, while this page is
 * reachable by any DossiersRead holder — exposing it here would 403 for
 * non-admin agents. A future admin-only consumer could add it back.
 */
@Component({
  selector: 'app-dossier-analytics',
  imports: [ChartBuilderComponent, ChartRendererComponent, EmptyStateComponent, DsCardComponent],
  templateUrl: './dossier-analytics.component.html',
  styleUrl: './dossier-analytics.component.scss',
})
export class DossierAnalyticsComponent implements OnInit {
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly analyticsService = inject(DossierAnalyticsService);
  private readonly notifications = inject(NotificationService);

  protected readonly metrics: ChartOption[] = [{ value: 'nombre_dossiers', label: 'Nombre de dossiers' }];

  protected readonly ready = signal(false);
  protected readonly dimensions = signal<ChartOption[]>([]);
  protected readonly filterTypes = signal<ChartFilterTypeConfig[]>([]);

  /** Le panneau de paramètres (ChartBuilderComponent) reste toujours visible — ces signaux ne pilotent que le contenu de la colonne résultat. */
  protected readonly hasSubmitted = signal(false);
  protected readonly chartTitle = signal<string | null>(null);
  protected readonly chartType = signal<ChartType>('bar');
  protected readonly series = signal<ChartSeries[]>([]);
  protected readonly loading = signal(false);

  protected readonly isEmptyResult = computed(
    () => this.hasSubmitted() && !this.loading() && this.series().every((s) => s.points.length === 0)
  );

  protected readonly chartSubtitle = computed(() => {
    const series = this.series();
    return `${series.length} série${series.length > 1 ? 's' : ''} · ${series.map((s) => s.label).join(', ')}`;
  });

  ngOnInit(): void {
    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => {
      const canonical: ChartFilterTypeConfig[] = [
        { value: 'annee', label: 'Année', kind: 'yearRange' },
        { value: 'mois', label: 'Mois', kind: 'multiselect', options: MONTHS },
        { value: 'statut', label: 'Statut', kind: 'multiselect', options: this.statusOptions() },
        {
          value: 'process_template_id',
          label: 'Type de démarche',
          kind: 'multiselect',
          options: response.data.map((t) => ({ value: String(t.id), label: t.label })),
        },
      ];
      this.filterTypes.set(canonical);
      this.dimensions.set(canonical.map((c) => ({ value: c.value, label: c.label })));
      this.ready.set(true);
    });
  }

  protected onSubmitted(formData: ChartFormData): void {
    this.hasSubmitted.set(true);
    this.chartTitle.set(this.buildTitle(formData));
    this.chartType.set(formData.chartType);
    this.loading.set(true);
    this.analyticsService.analyze(formData).subscribe({
      next: (series) => {
        this.series.set(this.resolveLabels(series, formData.qualite));
        this.loading.set(false);
      },
      error: () => {
        this.notifications.error('Impossible de générer le graphique.');
        this.loading.set(false);
      },
    });
  }

  /** ChartRendererComponent stays domain-agnostic — only this page knows that "statut" values are DossierStatus enum keys needing translation. */
  private resolveLabels(series: ChartSeries[], qualite: string): ChartSeries[] {
    if (qualite !== 'statut') {
      return series;
    }
    return series.map((s) => ({
      ...s,
      points: s.points.map((p) => ({ ...p, label: DOSSIER_STATUS_LABELS[p.label as DossierStatus]?.label ?? p.label })),
    }));
  }

  private buildTitle(formData: ChartFormData): string {
    const metricLabel = this.metrics.find((m) => m.value === formData.metric)?.label ?? formData.metric;
    const dimensionLabel = this.dimensions().find((d) => d.value === formData.qualite)?.label ?? formData.qualite;
    return `${metricLabel} par ${dimensionLabel}`;
  }

  private statusOptions(): ChartOption[] {
    return Object.entries(DOSSIER_STATUS_LABELS).map(([value, meta]) => ({ value, label: meta.label }));
  }
}
