import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../../core/services/http/base-api.service';
import { ActivityLog, ActivityLogFilter } from '../../../../core/models/admin/activity-log.model';
import { PaginatedResponse } from '../../../../core/models/common/pagination.model';

@Injectable({ providedIn: 'root' })
export class ActivityLogService extends BaseApiService {
  protected readonly resourcePath = 'admin/activity-log';

  list(filter?: ActivityLogFilter): Observable<PaginatedResponse<ActivityLog>> {
    return this.getList<ActivityLog>(filter);
  }

  listActions(): Observable<{ data: string[] }> {
    return this.http.get<{ data: string[] }>(`${this.resourceUrl()}/actions`);
  }
}
