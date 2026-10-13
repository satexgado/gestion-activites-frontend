import { DsBadgeVariant } from '../../design-system/ui/ds-badge/ds-badge.component';

/** The verb half of every action slug currently written by ActivityLog::record() (backend) — see the grep-confirmed
 * full list across AuthController/ClientController/VehicleController/DossierController/DossierWorkflowController/
 * DossierDocumentController/PortalDossierController/DocumentTypeController/ProcessTemplateController/Admin\*. */
const VERB_LABELS: Record<string, string> = {
  created: 'Créé',
  updated: 'Modifié',
  deleted: 'Supprimé',
  'status-changed': 'Statut modifié',
  'role-changed': 'Rôle modifié',
  login: 'Connexion',
  logout: 'Déconnexion',
  'profile-updated': 'Profil mis à jour',
  advanced: 'Étape avancée',
  'self-assigned': 'Auto-assigné',
  reassigned: 'Réassigné',
  cancelled: 'Annulé',
  uploaded: 'Déposé',
  validated: 'Validé',
  'uploaded-by-client': 'Déposé par le client',
  'template-downloaded': 'Modèle téléchargé',
  analyzed: 'Analyse générée',
  restored: 'Restauré',
  'linked-to-client': 'Lié à un client',
  requested: 'Demandé',
  'cancelled-by-client': 'Annulé par le client',
  'invoice-downloaded': 'Facture téléchargée',
  attached: 'Joint',
  detached: 'Détaché',
  'prix-confirmed': 'Prix confirmé',
  'prix-updated': 'Prix modifié',
  renamed: 'Renommé',
  'attached-by-client': 'Joint par le client',
  'history-exported-by-client': 'Historique exporté par le client',
  'created-by-client': 'Créé par le client',
  'document-attached': 'Document attaché',
  rejected: 'Rejeté',
  'expiration-updated': "Date d'expiration renseignée",
  'slot-added': 'Pièce ajoutée',
  'slot-removed': 'Pièce retirée',
  'etapes-updated': 'Étapes modifiées',
  'synced-from-template': 'Resynchronisé depuis le modèle',
};

/** Labels for slugs whose verb alone is ambiguous or not in VERB_LABELS — checked before the verb table. */
const ACTION_LABELS: Record<string, string> = {
  'auth:login-failed': 'Échec de connexion',
  'fichiers:downloaded': 'Fichier consulté',
  'exports:downloaded': 'Export téléchargé',
};

export function actionLabel(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const verb = action.split(':')[1] ?? action;
  return VERB_LABELS[verb] ?? verb.replace(/-/g, ' ');
}

export function actionVariant(action: string): DsBadgeVariant {
  if (action.endsWith(':created')) return 'success';
  if (action.endsWith(':deleted') || action.endsWith(':login-failed')) return 'danger';
  if (action.includes('login')) return 'info';
  return 'neutral';
}
