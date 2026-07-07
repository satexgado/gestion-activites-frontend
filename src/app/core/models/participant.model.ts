import { Branche } from "./branche.model";

export type Sexe = 'homme' | 'femme' | 'autre';
export type TrancheAge = '14-21' | '22-40' | '41+';

export interface Participant {
  id: number;
  nom: string;
  prenom: string;
  sexe: Sexe;
  tranche_age: TrancheAge;
  email?: string;
  telephone?: string;
  fonction?: string;
  organisation?: string;
  adresse?: string;
  branche_appartenance_id?: number;
  brancheAppartenance?: Branche;
}