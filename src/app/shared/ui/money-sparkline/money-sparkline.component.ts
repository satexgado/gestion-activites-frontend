import { Component, computed, input } from '@angular/core';
import { formatFcfa } from '../../../core/utils/currency.util';

export interface MoneySparklinePoint {
  date: string;
  amount: number;
}

/**
 * Same hand-rolled CSS-bars approach as SparklineComponent (no charting library), but for
 * money series instead of counts: FCFA-formatted tooltips, and an optional second series
 * rendered as a paired bar per day (the hand-rolled equivalent of a 2-series bar chart) —
 * both needs SparklineComponent has no input for. SparklineComponent itself stays untouched.
 */
@Component({
  selector: 'app-money-sparkline',
  templateUrl: './money-sparkline.component.html',
  styleUrl: './money-sparkline.component.scss',
})
export class MoneySparklineComponent {
  readonly points = input.required<MoneySparklinePoint[]>();
  readonly pointsSecondary = input<MoneySparklinePoint[] | undefined>(undefined);
  readonly secondaryLabel = input('');
  readonly primaryLabel = input('');

  protected readonly maxAmount = computed(() =>
    Math.max(1, ...this.points().map((p) => p.amount), ...(this.pointsSecondary() ?? []).map((p) => p.amount))
  );

  protected barHeightPercent(amount: number): number {
    return Math.max(4, (amount / this.maxAmount()) * 100);
  }

  protected secondaryAt(index: number): MoneySparklinePoint | null {
    return this.pointsSecondary()?.[index] ?? null;
  }

  protected pointLabel(point: MoneySparklinePoint, seriesLabel: string): string {
    const formatted = new Date(point.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    const prefix = seriesLabel ? `${seriesLabel} — ` : '';
    return `${formatted} — ${prefix}${formatFcfa(point.amount)}`;
  }
}
