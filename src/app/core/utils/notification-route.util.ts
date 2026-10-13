import { Router } from '@angular/router';

/**
 * Where a dossier notification leads. Staff screens expose a dossier page at `<basePath>/<id>`;
 * the client portal has no per-dossier page any more — it opens the dossier in the "Mes dossiers"
 * master-detail through a `dossier` query parameter.
 */
export function openDossierFromNotification(router: Router, basePath: string, dossierId: number): void {
  if (basePath === '/portal') {
    void router.navigate(['/portal/dossiers'], { queryParams: { dossier: dossierId } });
    return;
  }
  void router.navigate([basePath, dossierId]);
}
