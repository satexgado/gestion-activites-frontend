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
  email: string;
  telephone?: string;
  adresse?: string;
  identifiantLegal?: string;
  createdAt: string;
  updatedAt: string;
  /** Present only on list responses (see ClientController@index). */
  vehiclesCount?: number;
  dossiersCount?: number;
  /** Derived: has at least one non-final dossier. Present only on list responses. */
  actif?: boolean;
}
