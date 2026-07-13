import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { DashboardService } from './data/dashboard.service';
import { ClientService } from '../clients/data/client.service';
import { VehicleService } from '../vehicles/data/vehicle.service';
import { ProcessTemplateService } from '../process-templates/data/process-template.service';
import { DashboardSummary } from '../../core/models/dashboard/dashboard.model';
import { DOSSIER_STATUS_LABELS } from '../../core/config/route-data.types';
import { dossierStatusVariant } from '../../core/utils/status-variant.util';
import { clientDisplayName } from '../../core/utils/client-display-name.util';
import { DsCardComponent } from '../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../design-system/ui/ds-badge/ds-badge.component';
import { AuthService } from '../../core/services/auth.service';
import { GettingStartedChecklistComponent } from './getting-started-checklist/getting-started-checklist.component';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DsCardComponent, DsBadgeComponent, GettingStartedChecklistComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly processTemplateService = inject(ProcessTemplateService);

  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly loading = signal(true);

  private clientNames = new Map<number, string>();
  private vehiclePlates = new Map<number, string>();
  private processTemplateLabels = new Map<number, string>();

  ngOnInit(): void {
    forkJoin({
      summary: this.dashboardService.getSummary(),
      clients: this.clientService.list({ per_page: 100 }),
      vehicles: this.vehicleService.list({ per_page: 100 }),
      processTemplates: this.processTemplateService.list({ per_page: 100 }),
    }).subscribe(({ summary, clients, vehicles, processTemplates }) => {
      clients.data.forEach((c) => this.clientNames.set(c.id, clientDisplayName(c)));
      vehicles.data.forEach((v) => this.vehiclePlates.set(v.id, v.immatriculation ?? `${v.marque} ${v.modele}`));
      processTemplates.data.forEach((p) => this.processTemplateLabels.set(p.id, p.label));

      this.summary.set(summary);
      this.loading.set(false);
    });
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected readonly statusVariant = dossierStatusVariant;

  protected clientName(clientId: number): string {
    return this.clientNames.get(clientId) ?? `Client #${clientId}`;
  }

  protected vehiclePlate(vehicleId: number): string {
    return this.vehiclePlates.get(vehicleId) ?? `Véhicule #${vehicleId}`;
  }

  protected processTemplateLabel(processTemplateId: number): string {
    return this.processTemplateLabels.get(processTemplateId) ?? 'Dossier';
  }

  protected daysSince(isoDate: string): number {
    const ms = Date.now() - new Date(isoDate).getTime();
    return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
  }

  protected maxCount(summary: DashboardSummary): number {
    return Math.max(1, ...summary.dossiersByStatus.map((s) => s.count));
  }

  protected totalCount(summary: DashboardSummary): number {
    return Math.max(1, summary.dossiersByStatus.reduce((sum, s) => sum + s.count, 0));
  }
}
