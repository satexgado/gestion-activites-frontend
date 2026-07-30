import { Component, HostListener, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { AuthService } from '../../../core/services/auth.service';
import { OnboardingService } from '../../../core/services/onboarding.service';
import { OnboardingStep, TooltipPlacement } from '../../../core/config/onboarding-steps';

const HIGHLIGHT_CLASS = 'onboarding-tour__highlight';
const MAX_LOCATE_ATTEMPTS = 20;
const LOCATE_RETRY_MS = 100;
const POPOVER_WIDTH = 300;
/** Rough upper bound, not a measured value (same pragmatic estimate as HelpTooltipComponent.PANEL_MAX_HEIGHT) —
 * generous enough for this popover's title + body + action buttons, to decide whether it should flip to the
 * opposite side instead of opening into too little space. */
const POPOVER_MAX_HEIGHT_ESTIMATE = 220;
const VIEWPORT_MARGIN = 12;

/**
 * Sequential popover tour — mounted once per shell (BackofficeShellComponent /
 * PortalShellComponent), gated on `!onboardingService.tourCompleted()`. Steps can span
 * multiple routes (see OnboardingStep.route); the tour navigates there and polls for the
 * target element, since a lazy-loaded route's content isn't in the DOM the instant
 * navigation resolves. A step whose target never appears (wrong permission, slow render)
 * is skipped rather than blocking the tour.
 */
@Component({
  selector: 'app-onboarding-tour',
  imports: [CdkTrapFocus],
  templateUrl: './onboarding-tour.component.html',
  styleUrl: './onboarding-tour.component.scss',
})
export class OnboardingTourComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly onboardingService = inject(OnboardingService);

  readonly steps = input.required<OnboardingStep[]>();

  protected readonly visibleSteps = computed(() =>
    this.steps().filter((step) => !step.permissions?.length || this.authService.hasAnyPermission(step.permissions))
  );

  protected readonly currentIndex = signal(0);
  protected readonly currentStep = computed<OnboardingStep | null>(() => this.visibleSteps()[this.currentIndex()] ?? null);
  protected readonly targetRect = signal<DOMRect | null>(null);
  protected readonly ready = signal(false);

  private currentTarget: Element | null = null;
  private locateTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.locateCurrentTarget();
  }

  protected next(): void {
    this.clearHighlight();
    if (this.currentIndex() + 1 < this.visibleSteps().length) {
      this.currentIndex.update((i) => i + 1);
      this.locateCurrentTarget();
    } else {
      this.finish();
    }
  }

  protected skip(): void {
    this.finish();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.currentStep()) {
      this.skip();
    }
  }

  private finish(): void {
    this.clearHighlight();
    this.ready.set(false);
    this.onboardingService.complete().subscribe();
  }

  private locateCurrentTarget(attempt = 0): void {
    if (this.locateTimer) {
      clearTimeout(this.locateTimer);
      this.locateTimer = null;
    }

    const step = this.currentStep();
    if (!step) {
      return;
    }

    if (!this.router.url.split('?')[0].startsWith(step.route)) {
      this.router.navigateByUrl(step.route);
    }

    const target = document.querySelector(step.targetSelector);
    if (target) {
      this.ready.set(true);
      this.currentTarget = target;
      target.classList.add(HIGHLIGHT_CLASS);
      this.targetRect.set(target.getBoundingClientRect());
      return;
    }

    if (attempt >= MAX_LOCATE_ATTEMPTS) {
      // Target never showed up (permission mismatch not caught above, or a slow/broken
      // render) — skip rather than stall the tour indefinitely.
      this.next();
      return;
    }

    this.ready.set(false);
    this.locateTimer = setTimeout(() => this.locateCurrentTarget(attempt + 1), LOCATE_RETRY_MS);
  }

  private clearHighlight(): void {
    this.currentTarget?.classList.remove(HIGHLIGHT_CLASS);
    this.currentTarget = null;
  }

  @HostListener('window:resize')
  protected onResize(): void {
    if (this.currentTarget) {
      this.targetRect.set(this.currentTarget.getBoundingClientRect());
    }
  }

  /** Flips 'bottom'↔'top' when the target sits too close to that edge of the viewport for the
   * popover to fit — same principle as HelpTooltipComponent.recomputePosition()'s spaceBelow
   * check, adapted to this component's 4-direction placement model. 'left'/'right' are left as
   * configured (no known case where those overflow in practice). */
  protected readonly effectivePlacement = computed<TooltipPlacement | null>(() => {
    const rect = this.targetRect();
    const placement = this.currentStep()?.placement ?? null;
    if (!rect || !placement) return placement;

    if (placement === 'bottom') {
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      if (spaceBelow < POPOVER_MAX_HEIGHT_ESTIMATE + VIEWPORT_MARGIN && spaceAbove > spaceBelow) return 'top';
    } else if (placement === 'top') {
      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceAbove < POPOVER_MAX_HEIGHT_ESTIMATE + VIEWPORT_MARGIN && spaceBelow > spaceAbove) return 'bottom';
    }
    return placement;
  });

  /** position: fixed, so DOMRect's viewport-relative values need no scroll-offset math. */
  protected popoverTop(): number | null {
    const rect = this.targetRect();
    const placement = this.effectivePlacement();
    if (!rect) return null;
    if (placement === 'bottom') return rect.bottom + VIEWPORT_MARGIN;
    if (placement === 'right' || placement === 'left') return rect.top;
    return null;
  }

  protected popoverBottom(): number | null {
    const rect = this.targetRect();
    if (!rect || this.effectivePlacement() !== 'top') return null;
    return window.innerHeight - rect.top + VIEWPORT_MARGIN;
  }

  protected popoverLeft(): number | null {
    const rect = this.targetRect();
    const placement = this.effectivePlacement();
    if (!rect) return null;
    if (placement === 'bottom' || placement === 'top') {
      return Math.max(VIEWPORT_MARGIN, Math.min(rect.left, window.innerWidth - POPOVER_WIDTH - VIEWPORT_MARGIN));
    }
    if (placement === 'right') return rect.right + VIEWPORT_MARGIN;
    return null;
  }

  protected popoverRight(): number | null {
    const rect = this.targetRect();
    if (!rect || this.currentStep()?.placement !== 'left') return null;
    return window.innerWidth - rect.left + VIEWPORT_MARGIN;
  }
}
