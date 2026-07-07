// core/services/participant.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Participant } from '../models/participant.model';

@Injectable({ providedIn: 'root' })
export class ParticipantService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getAll(params?: any): Observable<{ data: Participant[]; meta: any }> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get<{ data: Participant[]; meta: any }>(`${this.apiUrl}/participants`, { params: httpParams });
  }

  getOne(id: number): Observable<Participant> {
    return this.http.get<Participant>(`${this.apiUrl}/participants/${id}`);
  }

  create(data: Partial<Participant>): Observable<Participant> {
    return this.http.post<Participant>(`${this.apiUrl}/participants`, data);
  }

  update(id: number, data: Partial<Participant>): Observable<Participant> {
    return this.http.put<Participant>(`${this.apiUrl}/participants/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/participants/${id}`);
  }

  getPresences(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/participants/${id}/presences`);
  }
}