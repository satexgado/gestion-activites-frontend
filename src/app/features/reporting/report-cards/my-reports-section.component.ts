import { Component, input, output } from '@angular/core';
import { SavedReport } from '../../../core/models/reporting/reporting.model';
import { ReportCardComponent } from './report-card.component';

/** "Mes rapports" — the current user's own saved reports (owner_id=me, is_default=false), editable/deletable. */
@Component({
  selector: 'app-my-reports-section',
  imports: [ReportCardComponent],
  templateUrl: './my-reports-section.component.html',
  styleUrl: './report-cards-section.component.scss',
})
export class MyReportsSectionComponent {
  readonly reports = input<SavedReport[]>([]);
  readonly loading = input(false);

  readonly run = output<SavedReport>();
  readonly delete = output<SavedReport>();
}
