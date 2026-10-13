export enum ClientType {
  Particulier = 'particulier',
  Professionnel = 'professionnel',
}

export interface Client {
  id: number;
  type: ClientType;
  nom: string;
  prenom?: string;
  nomLegal?: string;
  /** Optional — a client always has a phone number in practice, not necessarily an email. */
  email?: string;
  telephone: string;
  adresse?: string;
  identifiantLegal?: string;
  /** Client's opt-in/out for dossier notification emails — see PortalProfileController/DossierNotificationService. */
  emailNotificationsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  /** Present only on list responses (see ClientController@index). */
  vehiclesCount?: number;
  dossiersCount?: number;
  /** Portal account is enabled (users.is_active). False both for a deactivated account and for no account — use `hasAccount` to tell them apart (see clientAccountStatus()). Present on list/detail responses. */
  actif?: boolean;
  /** Whether a portal-login user (role='client') is linked to this client. Present on list/detail responses (see ClientController@index/show). */
  hasAccount?: boolean;
  /** The linked portal user's id, when hasAccount is true. */
  accountUserId?: number;
  /** Present only on list/detail responses — mirrors the other two ClientController::destroy() guard conditions. */
  fichiersCount?: number;
  tarifsSpecifiquesCount?: number;
}
