import { DatePipe } from '@angular/common';
import { Component, inject, input, output, signal } from '@angular/core';
import { DossierWorkflowService } from '../../data/dossier-workflow.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Permission } from '../../../../core/models/auth/permission.enum';
import { Dossier } from '../../../../core/models/dossier/dossier.model';
import { formatFcfa } from '../../../../core/utils/currency.util';
import { financialStatusVariant, FINANCIAL_STATUS_LABELS } from '../../../../core/utils/financial-status.util';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../../design-system/ui/ds-badge/ds-badge.component';

@Component({
  selector: 'app-facturation-card',
  imports: [DatePipe, DsCardComponent, DsBadgeComponent],
  templateUrl: './facturation-card.component.html',
  styleUrl: './facturation-card.component.scss',
})
export class FacturationCardComponent {
  private readonly workflowService = inject(DossierWorkflowService);
  protected readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly Permission = Permission;
  protected readonly formatFcfa = formatFcfa;
  protected readonly financialStatusVariant = financialStatusVariant;
  protected readonly financialStatusLabels = FINANCIAL_STATUS_LABELS;

  readonly dossier = input.required<Dossier>();
  readonly dossierUpdated = output<Dossier>();

  protected readonly confirming = signal(false);

  protected confirmPrix(): void {
    const montant = window.prompt('Prix à confirmer pour ce dossier (FCFA) :');
    if (!montant) {
      return;
    }
    const prix = Number(montant);
    if (Number.isNaN(prix) || prix < 0) {
      this.notifications.error('Montant invalide.');
      return;
    }

    this.confirming.set(true);
    this.workflowService.confirmPrix(this.dossier().id, prix).subscribe({
      next: (updated) => {
        this.dossierUpdated.emit(updated);
        this.notifications.success('Prix confirmé.');
        this.confirming.set(false);
      },
      error: () => this.confirming.set(false),
    });
  }
}
