import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Branche } from '../models/branche.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BrancheService {
  private apiUrl = `${environment.apiUrl}/branches`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Branche[]> {
    return this.http.get<Branche[]>(this.apiUrl);
  }

  getOne(id: number): Observable<Branche> {
    return this.http.get<Branche>(`${this.apiUrl}/${id}`);
  }

  create(data: Partial<Branche>): Observable<Branche> {
    return this.http.post<Branche>(this.apiUrl, data);
  }

  update(id: number, data: Partial<Branche>): Observable<Branche> {
    return this.http.put<Branche>(`${this.apiUrl}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}