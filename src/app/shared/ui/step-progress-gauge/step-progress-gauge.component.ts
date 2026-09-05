import { Component, computed, input } from '@angular/core';

/**
 * Segmented step-progress bar for a dossier row/card (Poste de travail) — presentation-only,
 * no equivalent existed elsewhere in the app (ds-process-stepper is the full vertical/horizontal
 * tracker used in the detail panel/sheet, too heavy for a dense table row or card). Reference
 * mockup's own jauge segmentée (poste-de-travail.html) had no reusable markup to copy (inline
 * styles only) — this is new, kept deliberately small and dumb: the caller computes which
 * segments are "reached" and the tone, this only renders them.
 */
@Component({
  selector: 'app-step-progress-gauge',
  templateUrl: './step-progress-gauge.component.html',
  styleUrl: './step-progress-gauge.component.scss',
})
export class StepProgressGaugeComponent {
  readonly totalSteps = input.required<number>();
  /** Number of segments to render as "reached", inclusive of the current step — 0 = none yet. */
  readonly filledCount = input.required<number>();
  readonly tone = input<'accent' | 'danger' | 'neutral'>('accent');

  protected readonly segments = computed(() =>
    Array.from({ length: Math.max(this.totalSteps(), 1) }, (_, i) => i < this.filledCount())
  );

  /** Makes the gauge self-sufficient for assistive tech — it's colour-only otherwise (accent vs
   * danger vs neutral segments), and not every caller repeats the same info in adjacent text
   * (dossier-row does, via stepCurrentLabel, but that's incidental, not a guarantee). */
  protected readonly ariaLabel = computed(
    () => `Étape ${this.filledCount()} sur ${this.totalSteps()}${this.tone() === 'danger' ? ' — en retard' : ''}`
  );
}
