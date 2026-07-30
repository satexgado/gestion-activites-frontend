import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Titulaire } from '../../../core/models/titulaire/titulaire.model';

/**
 * Client-portal titulaire access — a single scoped lookup (not a collection), gated
 * server-side to a titulaire that has at least one vehicle managed by the authenticated
 * client (see PortalTitulaireController::show()).
 */
@Injectable({ providedIn: 'root' })
export class PortalTitulaireService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  get(id: number): Observable<Titulaire> {
    return this.http.get<Titulaire>(`${this.apiUrl}/portal/titulaires/${id}`);
  }
}
