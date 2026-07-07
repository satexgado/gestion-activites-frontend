import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { VehicleFilter } from '../../../core/models/vehicle/vehicle-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

@Injectable({ providedIn: 'root' })
export class VehicleService extends BaseApiService {
  protected readonly resourcePath = 'vehicles';

  list(filter?: VehicleFilter): Observable<PaginatedResponse<Vehicle>> {
    return this.getList<Vehicle>(filter);
  }

  get(id: number): Observable<Vehicle> {
    return this.getOne<Vehicle>(id);
  }

  createOne(payload: Partial<Vehicle>): Observable<Vehicle> {
    return this.create<Vehicle>(payload);
  }

  updateOne(id: number, payload: Partial<Vehicle>): Observable<Vehicle> {
    return this.update<Vehicle>(id, payload);
  }

  delete(id: number): Observable<void> {
    return this.remove(id);
  }
}
