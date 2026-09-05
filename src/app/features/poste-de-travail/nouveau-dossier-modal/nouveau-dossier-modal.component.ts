import { Component, input, output } from '@angular/core';
import { ModalShellComponent } from '../../../shared/ui/modal-shell/modal-shell.component';
import { DossierFormComponent } from '../../dossiers/form/dossier-form.component';
import { Dossier } from '../../../core/models/dossier/dossier.model';

/**
 * Hosts the existing `DossierFormComponent` inside a modal instead of navigating to
 * `/dossiers/new` — Poste de travail's whole point is to work without ever leaving the page (see
 * plan doc "Politique modales/drawers"). `DossierFormComponent` itself is untouched in its usual
 * routed usage; this only exercises the additive `embedded`/`prefill*`/`created` inputs/output it
 * already exposes for exactly this purpose.
 */
@Component({
  selector: 'app-nouveau-dossier-modal',
  imports: [ModalShellComponent, DossierFormComponent],
  templateUrl: './nouveau-dossier-modal.component.html',
})
export class NouveauDossierModalComponent {
  readonly open = input(false);
  readonly prefillClientId = input<number | null>(null);

  readonly closed = output<void>();
  readonly created = output<Dossier>();
}
