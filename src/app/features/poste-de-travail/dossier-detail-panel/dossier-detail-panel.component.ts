import { Component, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { DossierDetailContentComponent } from '../dossier-detail-content/dossier-detail-content.component';
import { Dossier } from '../../../core/models/dossier/dossier.model';

/** Desktop's fixed right panel — reproduces poste-de-travail.html's own permanent 326px detail
 * panel (T:499) literally: always visible, shows an empty state until a row is selected. */
@Component({
  selector: 'app-dossier-detail-panel',
  imports: [EmptyStateComponent, DossierDetailContentComponent],
  templateUrl: './dossier-detail-panel.component.html',
  styleUrl: './dossier-detail-panel.component.scss',
})
export class DossierDetailPanelComponent {
  readonly dossier = input<Dossier | null>(null);
  readonly loading = input<boolean>(false);

  readonly dossierUpdated = output<Dossier>();
  readonly dossierDeleted = output<number>();
  readonly openNouveauDossierPourClient = output<number>();
}
