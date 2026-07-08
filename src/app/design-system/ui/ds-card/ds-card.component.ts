import { Component } from '@angular/core';

@Component({
  selector: 'ds-card',
  standalone: true,
  template: `<div class="ds-card"><ng-content /></div>`,
  styleUrl: './ds-card.component.scss',
})
export class DsCardComponent {}
