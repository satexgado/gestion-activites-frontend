import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActionQueueId, ActionQueueItems, ActionQueueSummary } from '../../../core/models/dossier/action-queue.model';

/** Read side of "Poste de travail — Par action" — the actions themselves go through DossierWorkflowService / PaiementService. */
@Injectable({ providedIn: 'root' })
export class ActionQueueService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dossiers/action-queues`;

  /** The queues the caller may work, with their counts. */
  queues(): Observable<ActionQueueSummary[]> {
    return this.http.get<{ data: ActionQueueSummary[] }>(this.baseUrl).pipe(map((response) => response.data));
  }

  items(queue: ActionQueueId): Observable<ActionQueueItems> {
    return this.http.get<ActionQueueItems>(`${this.baseUrl}/${queue}`);
  }
}
