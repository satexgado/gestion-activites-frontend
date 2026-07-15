export enum VehicleType {
  Vp = 'vp',
  Utilitaire = 'utilitaire',
  Moto = 'moto',
}

export interface Vehicle {
  id: number;
  clientId: number;
  immatriculation?: string;
  vin?: string;
  marque: string;
  modele: string;
  dateMiseEnCirculation?: string;
  type: VehicleType;
  createdAt: string;
  updatedAt: string;
  /** Present only on list responses (see VehicleController@index). */
  dossiersCount?: number;
  /** Present only on list responses, eager-loaded server-side (see VehicleController@index). */
  client?: { id: number; displayName: string };
}
