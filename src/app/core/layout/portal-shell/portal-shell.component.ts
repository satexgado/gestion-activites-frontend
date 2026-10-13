import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';
import { OnboardingService } from '../../services/onboarding.service';
import { NetworkStatusService } from '../../services/network-status.service';
import { PORTAL_NAV_ITEMS, NavItem } from '../../config/nav-items';
import { PORTAL_ONBOARDING_STEPS } from '../../config/onboarding-steps';
import { NotificationsBellComponent } from '../notifications-bell/notifications-bell.component';
import { OnboardingTourComponent } from '../../../shared/ui/onboarding-tour/onboarding-tour.component';
import { DsOfflineBadgeComponent } from '../../../design-system/ui/ds-offline-badge/ds-offline-badge.component';

/**
 * Client-portal shell — a read-only space. Wide screens: a top bar (brand, the four views, bell and
 * a "Mon profil" menu). Phones: a slim header (brand + bell) and a bottom tab bar with the same
 * views plus the profile. Wraps every /portal route.
 */
@Component({
  selector: 'app-portal-shell',
  standalone: true,
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, NotificationsBellComponent, OnboardingTourComponent, DsOfflineBadgeComponent],
  templateUrl: './portal-shell.component.html',
  styleUrl: './portal-shell.component.scss',
})
export class PortalShellComponent {
  protected readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  protected readonly onboardingService = inject(OnboardingService);
  protected readonly networkStatus = inject(NetworkStatusService);
  private readonly router = inject(Router);
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );
  protected readonly onboardingSteps = PORTAL_ONBOARDING_STEPS;

  protected readonly currentUser = this.authService.currentUser;
  protected readonly isMobile = signal(this.computeIsMobile());
  protected readonly menuOpen = signal(false);

  private readonly allowedItems = this.computeNavItems();
  /** Top-bar links: every view except the profile (which lives behind the "Mon profil" menu). */
  protected readonly viewLinks = this.allowedItems.filter((item) => item.route !== '/portal/profil');
  /** Phone tab bar: every view plus the profile, minus the desktop-only entries. */
  protected readonly tabs = this.allowedItems.filter((item) => !item.desktopOnly);

  /** A tab also reads as active on the sibling routes it fronts for ("Véhicules" on the titulaires screen). */
  protected isAlsoActive(item: NavItem): boolean {
    const url = this.currentUrl();
    return (item.alsoActiveOn ?? []).some((route) => url === route || url.startsWith(route + '/') || url.startsWith(route + '?'));
  }

  protected readonly initials = computed(() => {
    const name = this.currentUser?.name ?? '';
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  });

  @ViewChild('menuRef') private readonly menuRef?: ElementRef<HTMLElement>;

  @HostListener('window:resize')
  protected onResize(): void {
    this.isMobile.set(this.computeIsMobile());
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (this.menuOpen() && target instanceof Node && !this.menuRef?.nativeElement.contains(target)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.menuOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  protected logout(): void {
    // The local session is already cleared by logout(); leave for /login even if the server call failed
    // (offline, expired session) rather than stranding the user in the shell.
    const leave = () => {
      window.location.href = '/login';
    };
    this.authService.logout().subscribe({ next: leave, error: leave });
  }

  protected restartTour(): void {
    this.menuOpen.set(false);
    this.onboardingService.restart().subscribe();
  }

  protected toggleTheme(): void {
    this.themeService.toggle();
  }

  private computeNavItems(): NavItem[] {
    return PORTAL_NAV_ITEMS.filter((item) => this.canSeeNavItem(item));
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

  private computeIsMobile(): boolean {
    return typeof window !== 'undefined' && window.innerWidth <= 768;
  }
}
