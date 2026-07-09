import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationList, NotificationPage } from '../models/notification/notification.model';

/**
 * The backoffice notification bell's data — distinct from NotificationService
 * (the ngx-toastr wrapper for success/error banners). Single aggregate
 * endpoint, not a REST collection, so it doesn't extend BaseApiService
 * (same reasoning as DashboardService).
 */
@Injectable({ providedIn: 'root' })
export class NotificationsFeedService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(): Observable<NotificationList> {
    return this.http.get<NotificationList>(`${this.apiUrl}/notifications`);
  }

  listAll(params?: { page?: number; per_page?: number }): Observable<NotificationPage> {
    let httpParams = new HttpParams();
    if (params?.page) {
      httpParams = httpParams.set('page', params.page);
    }
    if (params?.per_page) {
      httpParams = httpParams.set('per_page', params.per_page);
    }
    return this.http.get<NotificationPage>(`${this.apiUrl}/notifications/all`, { params: httpParams });
  }

  markRead(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/notifications/${id}/read`, {});
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/notifications/read-all`, {});
  }
}
