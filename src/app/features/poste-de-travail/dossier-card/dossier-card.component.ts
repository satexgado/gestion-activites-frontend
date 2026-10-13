import { Component, computed, input, output } from '@angular/core';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { StepProgressGaugeComponent } from '../../../shared/ui/step-progress-gauge/step-progress-gauge.component';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { dossierRowView } from '../../../core/utils/dossier-row-view.util';
import { dossierPriorityAction, DossierPriorityActionId } from '../../../core/utils/dossier-priority-action.util';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { Dossier, DossierStatus } from '../../../core/models/dossier/dossier.model';

/**
 * Mobile card — reproduces the reference mockup's mobile card literally: badge, plate, step
 * gauge, avatar, and a footer "next action" band (see plan doc Bloc 2/5). Tapping the card body
 * opens the detail bottom-sheet; tapping the footer band emits the priority action id so the host
 * can open the sheet already positioned on what the band announces (the actions themselves live in
 * the detail content). The checkbox feeds the same bulk selection as the desktop table's.
 */
@Component({
  selector: 'app-dossier-card',
  imports: [DsBadgeComponent, DsAvatarComponent, StepProgressGaugeComponent],
  templateUrl: './dossier-card.component.html',
  styleUrl: './dossier-card.component.scss',
})
export class DossierCardComponent {
  readonly dossier = input.required<Dossier>();
  readonly checked = input(false);

  readonly checkToggle = output<void>();
  readonly cardTap = output<void>();
  readonly priorityAction = output<DossierPriorityActionId>();

  protected readonly statusVariant = dossierStatusVariant;
  protected readonly formatFcfa = formatFcfa;
  protected readonly view = computed(() => dossierRowView(this.dossier()));
  protected readonly priority = computed(() => dossierPriorityAction(this.dossier()));

  protected statusLabel(statut: DossierStatus): string {
    return DOSSIER_STATUS_LABELS[statut]?.label ?? statut;
  }
}
