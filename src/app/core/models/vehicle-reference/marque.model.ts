import { BaseFilter } from '../common/base-filter.model';

export interface Marque {
  id: number;
  label: string;
  /** Only present on list responses — how many vehicles use this marque, lets the list grey out "Supprimer". */
  vehiclesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface MarqueFilter extends BaseFilter {}
