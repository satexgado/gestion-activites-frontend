import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { AppRouteData } from '../../../core/config/route-data.types';

/**
 * Temporary stand-in rendered by feature route files until each screen is
 * implemented. Reads `title` from route data so one component can back every
 * placeholder route without per-feature boilerplate.
 */
@Component({
  selector: 'app-feature-placeholder',
  templateUrl: './feature-placeholder.component.html',
  styleUrl: './feature-placeholder.component.scss',
})
export class FeaturePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  protected readonly title = toSignal(
    this.route.data.pipe(map((data) => (data as AppRouteData).title ?? 'À venir')),
    { initialValue: 'À venir' }
  );
}
