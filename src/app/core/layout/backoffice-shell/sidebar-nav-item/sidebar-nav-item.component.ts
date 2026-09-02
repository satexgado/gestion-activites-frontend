import { Component, ElementRef, HostListener, computed, effect, inject, input, output, signal, viewChild, DestroyRef } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import { NavItem } from '../../../config/nav-items';
import { DsBadgeComponent } from '../../../../design-system/ui/ds-badge/ds-badge.component';
import { SidebarRailFlyoutCoordinatorService } from './sidebar-rail-flyout-coordinator.service';

/**
 * One top-level sidebar row: a plain link when item.children is empty,
 * otherwise an interactive disclosure trigger — inline accordion sublist in
 * expanded/mobile mode, floating flyout panel in collapsed rail mode.
 * Colocated with backoffice-shell (not design-system/ui) since its visual
 * chrome (.sidebar__group-label, navy tokens) is specific to this shell.
 *
 * `open` is a single uncontrolled signal reused for both accordion-expanded
 * and flyout-open state — same semantic meaning ("this group's children are
 * visible"); only the render target and close triggers differ by mode
 * (see railMode()).
 */
@Component({
  selector: 'app-sidebar-nav-item',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgTemplateOutlet, DsBadgeComponent],
  templateUrl: './sidebar-nav-item.component.html',
  styleUrl: './sidebar-nav-item.component.scss',
  host: { '[style.display]': "'contents'" },
})
export class SidebarNavItemComponent {
  private static nextId = 0;
  private readonly router = inject(Router);
  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly flyoutCoordinator = inject(SidebarRailFlyoutCoordinatorService);

  protected readonly panelId = `sidebar-nav-item-panel-${SidebarNavItemComponent.nextId++}`;

  readonly item = input.required<NavItem>();
  /** Pre-filtered by the parent's existing visibleChildren() — keeps this component "dumb" re:
   * permissions, canSeeNavItem stays the single source of truth (also reused by the command palette). */
  readonly visibleChildren = input<NavItem[]>([]);
  readonly collapsed = input(false);
  readonly isMobile = input(false);

  /** Parent calls its own existing closeMobileMenu() — kept as an output so this component owns no drawer state itself. */
  readonly closeMobileMenu = output<void>();

  protected readonly railMode = computed(() => this.collapsed() && !this.isMobile());
  protected readonly open = signal(false);

  private readonly triggerRef = viewChild<ElementRef<HTMLElement>>('trigger');
  protected readonly flyoutPosition = signal<{ top: number; left: number } | null>(null);

  private closeTimer: ReturnType<typeof setTimeout> | null = null;
  private static readonly CLOSE_DELAY_MS = 200;
  private static readonly FLYOUT_WIDTH = 220;
  private static readonly VIEWPORT_MARGIN = 8;
  private static readonly FLYOUT_GAP = 8;

  /** Tracks railMode() across ticks (plain field, not a signal) so the rail-entry effect below can
   * detect the exact deployed→rail transition instead of re-firing on every open() change. */
  private wasRailMode = false;

  // Second, independent subscriber to router.events — BackofficeShellComponent's own raw
  // Subscription (breadcrumb, mobileOpen side effects) is left untouched; router.events is a hot
  // Observable, multiple subscribers is a supported RxJS pattern.
  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)),
    { initialValue: null }
  );

  /** True once any visible child's route is the active route, using the exact match options
   * routerLinkActive="active" (no [routerLinkActiveOptions]) defaults to — keeps this aggregate
   * consistent with each leaf link's own active state rather than a second, divergent algorithm. */
  protected readonly isActiveGroup = computed(() => {
    this.navigationEnd();
    return this.visibleChildren().some((child) =>
      this.router.isActive(child.route, { paths: 'subset', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' })
    );
  });

  constructor() {
    // Auto-open on arrival — expanded mode only, driven by isActiveGroup transitioning (computed
    // signals are value-equality checked, so this doesn't re-run while isActiveGroup stays true
    // across further in-group navigation, letting a manual close stick). Mobile forces open
    // unconditionally, preserving today's "sublist always visible" mobile behavior exactly — the
    // mobile drawer is a third, separate mechanism, not one of the two modes this feature targets.
    // Rail-mode flyouts are never auto-opened, purely interaction-driven.
    effect(() => {
      if (this.isMobile() || (this.isActiveGroup() && !this.railMode())) {
        this.open.set(true);
      }
    });

    // Rail-mode mutual exclusion: if hovering/clicking a DIFFERENT item opens its flyout before
    // this one's own close-delay timer has run (sweeping the pointer down the rail, or a window
    // resize that drags the pointer across several icons), force this panel closed immediately
    // instead of letting two floating panels render on top of each other.
    effect(() => {
      const activeRoute = this.flyoutCoordinator.current();
      if (this.railMode() && this.open() && activeRoute !== null && activeRoute !== this.item().route) {
        this.open.set(false);
        this.clearCloseTimer();
      }
    });

    // Deployed→rail transition guard: collapsing the sidebar while a group is open in accordion
    // mode never touched open() before this effect — railMode() flipping true left open() stuck
    // at true, and the template's rail-mode flyout condition (railMode() && open()) rendered a
    // floating panel with no position ever computed for it (updateFlyoutPosition() is only ever
    // called from click/hover handlers, never reached via the accordion), stacking untethered
    // panels top-left for every group left open. Closes only on the false→true edge (never
    // rail→deployed) so the auto-open-on-active-route effect above stays the sole authority when
    // re-expanding — see the plan doc for why closing on every railMode() change would fight it.
    effect(() => {
      const rail = this.railMode();
      if (rail && !this.wasRailMode && this.open()) {
        this.open.set(false);
        this.clearCloseTimer();
        this.flyoutCoordinator.release(this.item().route);
      }
      this.wasRailMode = rail;
    });

    this.destroyRef.onDestroy(() => {
      this.clearCloseTimer();
      document.removeEventListener('scroll', this.onDocumentScroll, true);
      this.flyoutCoordinator.release(this.item().route);
    });
    document.addEventListener('scroll', this.onDocumentScroll, true);
  }

  @HostListener('window:resize')
  protected onWindowResize(): void {
    if (this.open() && this.railMode()) {
      this.open.set(false);
      this.clearCloseTimer();
      this.flyoutCoordinator.release(this.item().route);
    }
  }

  private onDocumentScroll = (): void => {
    // Closing (not repositioning) on scroll — cheaper, consistent with onWindowResize()'s own
    // force-close strategy for a transient hover panel.
    if (this.open() && this.railMode()) {
      this.open.set(false);
      this.clearCloseTimer();
      this.flyoutCoordinator.release(this.item().route);
    }
  };

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open() && !this.isMobile()) {
      this.open.set(false);
      this.clearCloseTimer();
      this.flyoutCoordinator.release(this.item().route);
      this.triggerRef()?.nativeElement.focus();
    }
  }

  /** ArrowDown/ArrowUp move focus between this group's own sub-links (wraps around) once open. */
  @HostListener('keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (!this.open() || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    const links = Array.from(this.elementRef.nativeElement.querySelectorAll<HTMLAnchorElement>('.sidebar-nav-item__sublink'));
    if (!links.length) return;
    event.preventDefault();
    const currentIndex = links.indexOf(document.activeElement as HTMLAnchorElement);
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    links[currentIndex === -1 ? 0 : (currentIndex + delta + links.length) % links.length].focus();
  }

  protected onTriggerClick(): void {
    if (this.isMobile()) {
      // Mobile sublists are always open (see the constructor effect) — toggling here would just
      // be fought back open on the next tick, so treat the header as inert for click purposes.
      return;
    }
    const next = !this.open();
    this.open.set(next);
    if (next && this.railMode()) {
      this.clearCloseTimer();
      this.updateFlyoutPosition();
      this.flyoutCoordinator.request(this.item().route);
    } else if (!next) {
      this.flyoutCoordinator.release(this.item().route);
    }
  }

  /** Bound on both the trigger and the flyout panel — the standard "hover bridge" so the mouse can
   * travel diagonally from icon to panel without it vanishing mid-transit. No-op outside rail mode. */
  protected onFlyoutMouseEnter(): void {
    if (!this.railMode()) return;
    this.clearCloseTimer();
    if (!this.open()) this.updateFlyoutPosition();
    this.open.set(true);
    this.flyoutCoordinator.request(this.item().route);
  }

  protected onFlyoutMouseLeave(): void {
    if (!this.railMode()) return;
    this.clearCloseTimer();
    this.closeTimer = setTimeout(() => {
      this.open.set(false);
      this.flyoutCoordinator.release(this.item().route);
    }, SidebarNavItemComponent.CLOSE_DELAY_MS);
  }

  protected onChildClick(): void {
    this.closeMobileMenu.emit();
    if (this.railMode()) {
      this.open.set(false);
      this.flyoutCoordinator.release(this.item().route);
    }
  }

  private clearCloseTimer(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }

  private updateFlyoutPosition(): void {
    const el = this.triggerRef()?.nativeElement;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const left = Math.min(
      rect.right + SidebarNavItemComponent.FLYOUT_GAP,
      window.innerWidth - SidebarNavItemComponent.FLYOUT_WIDTH - SidebarNavItemComponent.VIEWPORT_MARGIN
    );
    const estimatedHeight = 36 + this.visibleChildren().length * 36;
    const top = Math.min(
      rect.top,
      Math.max(SidebarNavItemComponent.VIEWPORT_MARGIN, window.innerHeight - estimatedHeight - SidebarNavItemComponent.VIEWPORT_MARGIN)
    );
    this.flyoutPosition.set({ top, left });
  }
}
