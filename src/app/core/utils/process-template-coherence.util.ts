import { ProcessTemplate } from '../models/process-template/process-template.model';

/** Même algorithme que DashboardController::coherenceModelesProcessus() (widget Dashboard,
 * admin-only) — reproduit ici en TS pur car etapes/documentsRequis sont déjà présents sur chaque
 * ligne de la liste des modèles, sans besoin d'appeler ce widget ni sa permission hasFullAccess(). */
export function processTemplateAlerts(template: Pick<ProcessTemplate, 'etapes' | 'documentsRequis'>): string[] {
  const stepCodes = template.etapes.map((e) => e.code);
  const counts = new Map<string, number>();
  for (const code of stepCodes) counts.set(code, (counts.get(code) ?? 0) + 1);
  const duplicateOrEmpty = [...counts.entries()]
    .filter(([code, count]) => count > 1 || code.trim() === '')
    .map(([code]) => code);

  const orphanCount = template.documentsRequis.filter(
    (r) => r.etapeCode != null && !stepCodes.includes(r.etapeCode)
  ).length;

  const alerts: string[] = [];
  if (duplicateOrEmpty.length > 0) {
    alerts.push(`Code(s) d'étape dupliqué(s) ou vide(s) : ${duplicateOrEmpty.join(', ')}`);
  }
  if (orphanCount > 0) {
    alerts.push(`${orphanCount} pièce${orphanCount > 1 ? 's' : ''} requise${orphanCount > 1 ? 's' : ''} avec un code d'étape introuvable`);
  }
  return alerts;
}
