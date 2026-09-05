import { Component, computed, input, output } from '@angular/core';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { StepProgressGaugeComponent } from '../../../shared/ui/step-progress-gauge/step-progress-gauge.component';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import { formatFcfa } from '../../../core/utils/currency.util';
import { dossierRowView } from '../../../core/utils/dossier-row-view.util';
import { DOSSIER_STATUS_LABELS } from '../../../core/config/route-data.types';
import { Dossier, DossierStatus } from '../../../core/models/dossier/dossier.model';

/**
 * Desktop table row — the reference mockup's desktop file has no "card" at all (a dense CSS
 * grid table row), so this mirrors that literally rather than reusing the mobile card's layout
 * (see plan doc "Reformulation du nom/de l'architecture"). No quick-action row/"…" button live
 * here — those only exist in the detail panel (DossierDetailContentComponent), matching the
 * reference exactly.
 */
@Component({
  selector: 'app-dossier-row',
  imports: [DsBadgeComponent, DsAvatarComponent, StepProgressGaugeComponent],
  templateUrl: './dossier-row.component.html',
  styleUrl: './dossier-row.component.scss',
  host: { '[class.dossier-row--selected]': 'selected()' },
})
export class DossierRowComponent {
  readonly dossier = input.required<Dossier>();
  readonly selected = input(false);
  readonly checked = input(false);

  readonly rowClick = output<void>();
  readonly checkToggle = output<void>();

  protected readonly statusVariant = dossierStatusVariant;
  protected readonly formatFcfa = formatFcfa;
  protected readonly view = computed(() => dossierRowView(this.dossier()));

  protected statusLabel(statut: DossierStatus): string {
    return DOSSIER_STATUS_LABELS[statut]?.label ?? statut;
  }
}
