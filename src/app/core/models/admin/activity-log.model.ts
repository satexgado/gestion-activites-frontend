import { BaseFilter } from '../common/base-filter.model';

/** One row of the app-wide audit trail — see ActivityLog::record() on the backend. */
export interface ActivityLog {
  id: number;
  actorId: number | null;
  actorName: string;
  action: string;
  description: string;
  subjectType: string | null;
  subjectId: number | null;
  createdAt: string;
}

export interface ActivityLogFilter extends BaseFilter {
  action?: string;
  actor_id?: number;
  date_from?: string;
  date_to?: string;
}
