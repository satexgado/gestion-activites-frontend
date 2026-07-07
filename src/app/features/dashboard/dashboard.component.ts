import { Component, OnInit, inject, signal } from '@angular/core';
import { DashboardService } from './data/dashboard.service';
import { DashboardSummary } from '../../core/models/dashboard/dashboard.model';
import { DOSSIER_STATUS_LABELS } from '../../core/config/route-data.types';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe((summary) => {
      this.summary.set(summary);
      this.loading.set(false);
    });
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected maxCount(summary: DashboardSummary): number {
    return Math.max(1, ...summary.dossiersByStatus.map((s) => s.count));
  }
}
