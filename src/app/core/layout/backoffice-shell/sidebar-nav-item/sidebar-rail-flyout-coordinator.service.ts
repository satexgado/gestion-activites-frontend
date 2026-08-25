import { Injectable, signal } from '@angular/core';

/**
 * Cross-instance mutual exclusion for rail-mode sidebar flyouts. Each SidebarNavItemComponent's
 * own `open` signal stays local (accordion/mobile mode keep multiple groups open, unaffected) —
 * this service only governs rail mode: without it, moving the pointer from one rail icon straight
 * to another fires a delayed close on the old one + an immediate open on the new one, leaving both
 * panels visible/overlapping for up to CLOSE_DELAY_MS. Provided per BackofficeShellComponent (not
 * root) — scoped to one shell instance, never leaks into the portal shell, which doesn't use this
 * component at all.
 */
@Injectable()
export class SidebarRailFlyoutCoordinatorService {
  private readonly openRoute = signal<string | null>(null);
  readonly current = this.openRoute.asReadonly();

  request(route: string): void {
    this.openRoute.set(route);
  }

  release(route: string): void {
    if (this.openRoute() === route) {
      this.openRoute.set(null);
    }
  }
}
