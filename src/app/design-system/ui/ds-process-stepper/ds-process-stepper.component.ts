import { Component, input } from '@angular/core';

export type ProcessStepState = 'done' | 'current' | 'upcoming' | 'cancelled';

/** One rendered step — state/meta text are computed by the caller (see dossier-detail.component.ts's stepState/stepEvent), this component only renders. */
export interface ProcessStepView {
  label: string;
  state: ProcessStepState;
  meta?: string;
}

/**
 * Shared process tracker — `layout: 'vertical'` is the back-office's existing
 * icon-and-line stepper (dossier-detail), `layout: 'horizontal'` is the
 * portail client's compact numbered-circle frieze. Same state vocabulary,
 * same colors, two templates.
 */
@Component({
  selector: 'ds-process-stepper',
  standalone: true,
  templateUrl: './ds-process-stepper.component.html',
  styleUrl: './ds-process-stepper.component.scss',
})
export class DsProcessStepperComponent {
  readonly steps = input.required<ProcessStepView[]>();
  readonly layout = input<'vertical' | 'horizontal'>('vertical');
}
