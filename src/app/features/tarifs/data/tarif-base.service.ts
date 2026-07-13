import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { TarifBase, TarifBasePayload } from '../../../core/models/tarif/tarif-base.model';
import { TarifBaseFilter } from '../../../core/models/tarif/tarif-base-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

/** Append-only catalog — no update/delete methods, mirrors the backend's index+store-only route. */
@Injectable({ providedIn: 'root' })
export class TarifBaseService extends BaseApiService {
  protected readonly resourcePath = 'tarifs-base';

  list(filter?: TarifBaseFilter): Observable<PaginatedResponse<TarifBase>> {
    return this.getList<TarifBase>(filter);
  }

  createOne(payload: TarifBasePayload): Observable<TarifBase> {
    return this.create<TarifBase>(payload);
  }
}
