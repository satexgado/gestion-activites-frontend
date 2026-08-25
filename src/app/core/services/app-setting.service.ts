import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AppSettingValue {
  key: string;
  value: number | string;
}

/** Generic admin settings API — see App\Models\AppSetting / Admin\AppSettingController. */
@Injectable({ providedIn: 'root' })
export class AppSettingService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(): Observable<AppSettingValue[]> {
    return this.http.get<AppSettingValue[]>(`${this.apiUrl}/admin/app-settings`);
  }

  update(key: string, value: number | string): Observable<AppSettingValue> {
    return this.http.put<AppSettingValue>(`${this.apiUrl}/admin/app-settings/${key}`, { value });
  }
}
