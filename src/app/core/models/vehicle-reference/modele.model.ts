import { BaseFilter } from '../common/base-filter.model';

export interface Modele {
  id: number;
  label: string;
  /** Only present on list responses — how many vehicles use this modèle, lets the list grey out "Supprimer". */
  vehiclesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ModeleFilter extends BaseFilter {}
