import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BACKOFFICE_NAV_ITEMS, NavItem } from '../../config/nav-items';
import { Permission } from '../../models/auth/permission.enum';

@Component({
  selector: 'app-backoffice-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './backoffice-shell.component.html',
  styleUrl: './backoffice-shell.component.scss',
})
export class BackofficeShellComponent {
  protected readonly authService = inject(AuthService);

  protected readonly currentUser = this.authService.currentUser;
  protected isSidebarOpen = false;
  protected isMobile = false;

  protected readonly navItems = computed(() =>
    BACKOFFICE_NAV_ITEMS.filter((item) => this.canSeeNavItem(item))
  );

  ngOnInit(): void {
    this.checkScreenWidth();
    this.authService.currentUser$.subscribe(() => {
      // Trigger nav recomputation when user loads.
    });
  }

  protected canSeeNavItem(item: NavItem): boolean {
    if (item.roles?.length && !this.authService.hasRole(item.roles)) {
      return false;
    }
    if (item.permissions?.length && !this.authService.hasAnyPermission(item.permissions)) {
      return false;
    }
    if (item.children?.length) {
      return item.children.some((child) => this.canSeeNavItem(child));
    }
    return true;
  }

  protected visibleChildren(item: NavItem): NavItem[] {
    return (item.children ?? []).filter((child) => this.canSeeNavItem(child));
  }

  protected checkScreenWidth(): void {
    this.isMobile = window.innerWidth <= 768;
    if (!this.isMobile) {
      this.isSidebarOpen = false;
    }
  }

  protected toggleSidebar(): void {
    if (this.isMobile) {
      this.isSidebarOpen = !this.isSidebarOpen;
    }
  }

  protected closeSidebar(): void {
    if (this.isMobile) {
      this.isSidebarOpen = false;
    }
  }

  protected logout(): void {
    this.authService.logout().subscribe(() => {
      window.location.href = '/login';
    });
    this.closeSidebar();
  }
}
