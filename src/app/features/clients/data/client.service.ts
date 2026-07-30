import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { Client } from '../../../core/models/client/client.model';
import { ClientFilter } from '../../../core/models/client/client-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';
import { SearchableSelectSuggestions } from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';

@Injectable({ providedIn: 'root' })
export class ClientService extends BaseApiService {
  protected readonly resourcePath = 'clients';

  list(filter?: ClientFilter): Observable<PaginatedResponse<Client>> {
    return this.getList<Client>(filter);
  }

  /** ds-searchable-select suggestions (Bloc 1bis) — "récents"/"fréquents" clients for the current user, shown before any search text is typed. */
  suggestions(): Observable<SearchableSelectSuggestions> {
    return this.http.get<SearchableSelectSuggestions>(`${this.resourceUrl()}/suggestions`);
  }

  get(id: number): Observable<Client> {
    return this.getOne<Client>(id);
  }

  createOne(payload: Partial<Client>): Observable<Client> {
    return this.create<Client>(payload);
  }

  updateOne(id: number, payload: Partial<Client>): Observable<Client> {
    return this.update<Client>(id, payload);
  }

  delete(id: number): Observable<void> {
    return this.remove(id);
  }

  restore(id: number): Observable<Client> {
    return this.restoreOne<Client>(id);
  }
}
