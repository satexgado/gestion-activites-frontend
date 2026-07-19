import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent, PreviewDrawerComponent } from '../../../../shared';
import { AdminUserService } from '../data/admin-user.service';
import { RoleService } from '../../roles/data/role.service';
import { PermissionCatalogService } from '../../roles/data/permission-catalog.service';
import { AdminUser } from '../../../../core/models/admin/admin-user.model';
import { AdminUserFilter } from '../../../../core/models/admin/admin-user-filter.model';
import { Role } from '../../../../core/models/admin/role.model';
import { PermissionCatalogItem } from '../../../../core/models/admin/permission-catalog-item.model';
import { PaginationMeta } from '../../../../core/models/common/pagination.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { groupPermissionsByCatalog, PermissionGroup } from '../../../../core/utils/permission-group.util';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../../design-system/ui/ds-badge/ds-badge.component';
import { DsAvatarComponent } from '../../../../design-system/ui/ds-avatar/ds-avatar.component';
import { DsPaginationComponent } from '../../../../design-system/ui/ds-pagination/ds-pagination.component';

@Component({
  selector: 'app-admin-user-list',
  imports: [
    RouterLink,
    EmptyStateComponent,
    PreviewDrawerComponent,
    DsCardComponent,
    DsBadgeComponent,
    DsAvatarComponent,
    DsPaginationComponent,
  ],
  templateUrl: './admin-user-list.component.html',
  styleUrl: './admin-user-list.component.scss',
})
export class AdminUserListComponent implements OnInit {
  private readonly userService = inject(AdminUserService);
  private readonly roleService = inject(RoleService);
  private readonly permissionCatalogService = inject(PermissionCatalogService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  protected readonly rows = signal<AdminUser[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly roleFilter = signal('');
  protected readonly statusFilter = signal<'' | 'true' | 'false'>('');
  protected readonly roles = signal<Role[]>([]);

  /** Fixed-length placeholder array for skeleton rows while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  private filter: AdminUserFilter = { page: 1, per_page: 10 };
  private permissionCatalog: PermissionCatalogItem[] = [];

  protected readonly previewOpen = signal(false);
  protected readonly previewLoading = signal(false);
  protected readonly previewUser = signal<AdminUser | null>(null);
  protected readonly previewRole = signal<Role | null>(null);
  protected readonly previewPermissionGroups = signal<PermissionGroup[]>([]);

  ngOnInit(): void {
    this.load();
    this.roleService.list().subscribe((roles) => this.roles.set(roles));
    this.permissionCatalogService.list().subscribe((response) => {
      this.permissionCatalog = response.data;
    });
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  }

  protected onRoleFilterChange(value: string): void {
    this.roleFilter.set(value);
    this.filter = { ...this.filter, role: value || undefined, page: 1 };
    this.load();
  }

  protected onStatusFilterChange(value: string): void {
    this.statusFilter.set(value as '' | 'true' | 'false');
    this.filter = { ...this.filter, is_active: value === '' ? undefined : value === 'true', page: 1 };
    this.load();
  }

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected openUserPreview(user: AdminUser): void {
    this.previewOpen.set(true);
    this.previewLoading.set(true);
    this.previewUser.set(user);
    this.previewRole.set(null);
    this.previewPermissionGroups.set([]);

    const role = this.roles().find((r) => r.name === user.role);
    if (!role) {
      this.previewLoading.set(false);
      return;
    }

    this.roleService.get(role.id).subscribe({
      next: (detail) => {
        this.previewRole.set(detail);
        this.previewPermissionGroups.set(groupPermissionsByCatalog(detail.permissionIds, this.permissionCatalog));
        this.previewLoading.set(false);
      },
      error: () => {
        this.previewLoading.set(false);
        this.notifications.error("Impossible de charger l'aperçu du rôle.");
      },
    });
  }

  protected closePreview(): void {
    this.previewOpen.set(false);
  }

  protected toggleStatus(user: AdminUser): void {
    const nextActive = !user.isActive;
    const verb = nextActive ? 'réactiver' : 'désactiver';
    this.confirmDialog
      .confirm({ title: `Confirmer`, message: `Voulez-vous ${verb} le compte de "${user.name}" ?` })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.userService.updateStatus(user.id, nextActive).subscribe(() => {
          this.notifications.success(nextActive ? 'Compte réactivé.' : 'Compte désactivé.');
          this.load();
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    this.userService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
