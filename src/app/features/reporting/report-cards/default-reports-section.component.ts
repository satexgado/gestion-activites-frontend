import { Component, input, output } from '@angular/core';
import { SavedReport } from '../../../core/models/reporting/reporting.model';
import { ReportCardComponent } from './report-card.component';

const DEFAULT_REPORT_ICONS: Record<string, string> = {
  dossiers_count: 'fas fa-chart-pie',
  dossiers_delai_moyen: 'fas fa-hourglass-half',
  vehicles_count: 'fas fa-car',
  dossiers_en_retard: 'fas fa-exclamation-triangle',
  clients_actifs_count: 'fas fa-user-check',
  dossiers_chiffre_affaires: 'fas fa-sack-dollar',
  dossiers_montant_encaisse: 'fas fa-hand-holding-dollar',
  dossiers_montant_restant_du: 'fas fa-file-invoice-dollar',
  dossiers_en_retard_paiement: 'fas fa-triangle-exclamation',
};

/** "Rapports par défaut" — read-only cards seeded by DefaultReportsSeeder, see SavedReportController::index({default:1}). */
@Component({
  selector: 'app-default-reports-section',
  imports: [ReportCardComponent],
  templateUrl: './default-reports-section.component.html',
  styleUrl: './report-cards-section.component.scss',
})
export class DefaultReportsSectionComponent {
  readonly reports = input<SavedReport[]>([]);
  readonly loading = input(false);

  readonly run = output<SavedReport>();
  readonly customize = output<SavedReport>();

  protected iconFor(report: SavedReport): string {
    return DEFAULT_REPORT_ICONS[report.metric] ?? 'fas fa-chart-bar';
  }
}
