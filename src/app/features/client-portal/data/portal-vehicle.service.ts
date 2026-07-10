import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';

/** Client-portal vehicle access — flat, unpaginated (a client's own fleet is small), scoped server-side to the authenticated user's client_id. */
@Injectable({ providedIn: 'root' })
export class PortalVehicleService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/portal/vehicles`);
  }

  createOne(payload: Partial<Vehicle>): Observable<Vehicle> {
    return this.http.post<Vehicle>(`${this.apiUrl}/portal/vehicles`, payload);
  }
}
