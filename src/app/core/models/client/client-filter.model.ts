import { BaseFilter } from '../common/base-filter.model';
import { ClientType } from './client.model';

export interface ClientFilter extends BaseFilter {
  type?: ClientType;
  /** Portal-account status — see ClientController::applyFilters(). */
  compte?: ClientAccountFilter;
}

export type ClientAccountFilter = 'actif' | 'inactif' | 'sans_compte';
