import { Component, ElementRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationsFeedService } from '../../services/notifications-feed.service';
import { AppNotification } from '../../models/notification/notification.model';

const TYPE_ICONS: Record<string, string> = {
  creation: 'fas fa-plus-circle',
  assignation: 'fas fa-user-tag',
  etape: 'fas fa-arrow-right',
  annulation: 'fas fa-ban',
  finalisation: 'fas fa-check-circle',
  document_upload: 'fas fa-upload',
  document_validation: 'fas fa-clipboard-check',
};

/**
 * Backoffice topbar notification bell — reads dossier_events rows addressed
 * to the current user (see NotificationsFeedService / NotificationController).
 * Same open/close-on-outside-click shape as GlobalSearchComponent.
 */
@Component({
  selector: 'app-notifications-bell',
  imports: [],
  templateUrl: './notifications-bell.component.html',
  styleUrl: './notifications-bell.component.scss',
})
export class NotificationsBellComponent implements OnInit {
  private readonly notificationsService = inject(NotificationsFeedService);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  protected readonly open = signal(false);
  protected readonly loading = signal(false);
  protected readonly notifications = signal<AppNotification[]>([]);
  protected readonly unreadCount = signal(0);

  ngOnInit(): void {
    this.refresh();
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

  protected toggle(): void {
    this.open.update((v) => !v);
    if (this.open()) {
      this.refresh();
    }
  }

  protected close(): void {
    this.open.set(false);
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
    this.close();
    this.router.navigate(['/dossiers', notification.dossierId]);
  }

  protected markAllRead(): void {
    this.notificationsService.markAllRead().subscribe(() => {
      this.notifications.update((list) => list.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
      this.unreadCount.set(0);
    });
  }

  private refresh(): void {
    this.loading.set(true);
    this.notificationsService.list().subscribe({
      next: (response) => {
        this.notifications.set(response.data);
        this.unreadCount.set(response.unreadCount);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (this.open() && target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.close();
  }
}
