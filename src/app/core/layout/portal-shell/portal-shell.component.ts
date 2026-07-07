import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PORTAL_NAV_ITEMS, NavItem } from '../../config/nav-items';

/** Shell for the client-facing self-service area, mounted at /portal. */
@Component({
  selector: 'app-portal-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './portal-shell.component.html',
  styleUrl: './portal-shell.component.scss',
})
export class PortalShellComponent {
  private readonly authService = inject(AuthService);

  protected readonly currentUser = this.authService.currentUser;

  protected readonly navItems = computed(() =>
    PORTAL_NAV_ITEMS.filter((item) => this.canSeeNavItem(item))
  );

  protected logout(): void {
    this.authService.logout().subscribe(() => {
      window.location.href = '/login';
    });
  }

  private canSeeNavItem(item: NavItem): boolean {
    if (item.roles?.length && !this.authService.hasRole(item.roles)) {
      return false;
    }
    if (item.permissions?.length && !this.authService.hasAnyPermission(item.permissions)) {
      return false;
    }
    return true;
  }
}
