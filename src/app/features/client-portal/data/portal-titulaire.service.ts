import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Titulaire } from '../../../core/models/titulaire/titulaire.model';

/**
 * Client-portal titulaire access — read-only, flat and unpaginated (a client manages a handful of titulaires),
 * scoped server-side to the authenticated user's client_id. The connected client's own row comes first (`isSelf`).
 */
@Injectable({ providedIn: 'root' })
export class PortalTitulaireService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(): Observable<Titulaire[]> {
    return this.http.get<Titulaire[]>(`${this.apiUrl}/portal/titulaires`);
  }
}
