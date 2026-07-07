export enum ClientType {
  Particulier = 'particulier',
  Professionnel = 'professionnel',
}

export interface Client {
  id: number;
  type: ClientType;
  nom: string;
  prenom?: string;
  raisonSociale?: string;
  email: string;
  telephone?: string;
  adresse?: string;
  siret?: string;
  createdAt: string;
  updatedAt: string;
}
