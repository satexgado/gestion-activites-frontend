import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../../core/services/http/base-api.service';
import { DossierAssignment, DossierAssignmentFilter } from '../../../../core/models/admin/dossier-assignment.model';
import { PaginatedResponse } from '../../../../core/models/common/pagination.model';

@Injectable({ providedIn: 'root' })
export class DossierAssignmentService extends BaseApiService {
  protected readonly resourcePath = 'admin/dossier-assignments';

  list(filter?: DossierAssignmentFilter): Observable<PaginatedResponse<DossierAssignment>> {
    return this.getList<DossierAssignment>(filter);
  }

  /** Id + name only — the assignee picker's data source (no access to the full user directory needed). */
  assignees(): Observable<{ data: { id: number; name: string }[] }> {
    return this.http.get<{ data: { id: number; name: string }[] }>(`${this.url()}/assignees`);
  }

  reassign(dossierId: number, assigneeId: number | null): Observable<DossierAssignment> {
    return this.http.patch<DossierAssignment>(this.url(dossierId), { assigneeId });
  }
}
