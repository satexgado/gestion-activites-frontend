import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationsFeedService } from '../../../core/services/notifications-feed.service';
import { AppNotification } from '../../../core/models/notification/notification.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { EmptyStateComponent } from '../../../shared';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';

const TYPE_ICONS: Record<string, string> = {
  creation: 'fas fa-plus-circle',
  assignation: 'fas fa-user-tag',
  etape: 'fas fa-arrow-right',
  annulation: 'fas fa-ban',
  finalisation: 'fas fa-check-circle',
  document_upload: 'fas fa-upload',
  document_validation: 'fas fa-clipboard-check',
};

@Component({
  selector: 'app-profile-notifications-list',
  imports: [EmptyStateComponent, DsPaginationComponent],
  templateUrl: './profile-notifications-list.component.html',
  styleUrl: './profile-notifications-list.component.scss',
})
export class ProfileNotificationsListComponent implements OnInit {
  private readonly notificationsService = inject(NotificationsFeedService);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly notifications = signal<AppNotification[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly unreadCount = signal(0);

  private page = 1;

  ngOnInit(): void {
    this.load();
  }

  protected typeIcon(type: string): string {
    return TYPE_ICONS[type] ?? 'fas fa-circle-info';
  }

  protected timeAgo(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime();
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return "à l'instant";
    if (minutes < 60) return `il y a ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `il y a ${hours} h`;
    const days = Math.floor(hours / 24);
    return `il y a ${days} j`;
  }

  protected onPageChange(page: number): void {
    this.page = page;
    this.load();
  }

  protected openNotification(notification: AppNotification): void {
    if (!notification.readAt) {
      this.notificationsService.markRead(notification.id).subscribe(() => {
        this.notifications.update((list) =>
          list.map((n) => (n.id === notification.id ? { ...n, readAt: new Date().toISOString() } : n))
        );
        this.unreadCount.update((count) => Math.max(0, count - 1));
      });
    }
    this.router.navigate(['/dossiers', notification.dossierId]);
  }

  protected markAllRead(): void {
    this.notificationsService.markAllRead().subscribe(() => {
      this.notifications.update((list) => list.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
      this.unreadCount.set(0);
    });
  }

  private load(): void {
    this.loading.set(true);
    this.notificationsService.listAll({ page: this.page, per_page: 10 }).subscribe({
      next: (response) => {
        this.notifications.set(response.data);
        this.meta.set(response.meta);
        this.unreadCount.set(response.unreadCount);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
