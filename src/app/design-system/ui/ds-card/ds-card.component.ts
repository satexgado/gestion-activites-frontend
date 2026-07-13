import { Component, input } from '@angular/core';

export type DsCardVariant = 'default' | 'danger';

@Component({
  selector: 'ds-card',
  standalone: true,
  template: `<div class="ds-card" [class.ds-card--danger]="variant() === 'danger'"><ng-content /></div>`,
  styleUrl: './ds-card.component.scss',
})
export class DsCardComponent {
  readonly variant = input<DsCardVariant>('default');
}
