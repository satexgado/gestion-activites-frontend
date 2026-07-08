import { Component, signal } from '@angular/core';
import { DsBadgeComponent, DsBadgeVariant } from '../ui/ds-badge/ds-badge.component';
import { DsCardComponent } from '../ui/ds-card/ds-card.component';

interface ColorSwatch {
  token: string;
  label: string;
}

interface StatusSample {
  variant: DsBadgeVariant;
  label: string;
}

/**
 * Isolated style-guide page for the AutoSuivi redesign — validates tokens
 * and base components before any real screen is migrated. Not part of the
 * app shell/routes used by real screens: no sidebar, no auth guard, and its
 * dark-mode toggle only flips `data-theme` on this page's own root element,
 * never on <html>/<body>, so it can't leak into the rest of the app.
 */
@Component({
  selector: 'app-design-system-page',
  standalone: true,
  imports: [DsBadgeComponent, DsCardComponent],
  templateUrl: './design-system-page.component.html',
  styleUrl: './design-system-page.component.scss',
})
export class DesignSystemPageComponent {
  protected readonly theme = signal<'light' | 'dark'>('light');

  protected readonly surfaceColors: ColorSwatch[] = [
    { token: '--color-bg', label: 'Background' },
    { token: '--color-surface', label: 'Surface' },
    { token: '--color-surface-2', label: 'Surface 2' },
    { token: '--color-sunken', label: 'Sunken' },
    { token: '--color-border', label: 'Border' },
    { token: '--color-border-strong', label: 'Border strong' },
  ];

  protected readonly textColors: ColorSwatch[] = [
    { token: '--color-text-primary', label: 'Text primary' },
    { token: '--color-text-secondary', label: 'Text secondary' },
    { token: '--color-text-tertiary', label: 'Text tertiary' },
  ];

  protected readonly brandColors: ColorSwatch[] = [
    { token: '--color-navy', label: 'Navy (chrome)' },
    { token: '--color-accent', label: 'Accent' },
    { token: '--color-accent-hover', label: 'Accent hover' },
    { token: '--color-accent-2', label: 'Accent 2 (teal)' },
  ];

  protected readonly statusColors: ColorSwatch[] = [
    { token: '--color-success', label: 'Success' },
    { token: '--color-warning', label: 'Warning' },
    { token: '--color-danger', label: 'Danger' },
    { token: '--color-info', label: 'Info' },
  ];

  protected readonly statusSamples: StatusSample[] = [
    { variant: 'success', label: 'En cours' },
    { variant: 'warning', label: 'En attente' },
    { variant: 'info', label: 'Finalisé' },
    { variant: 'danger', label: 'Rejeté' },
    { variant: 'neutral', label: 'Brouillon' },
  ];

  protected readonly typeScale = [
    { class: 'text-3xl', label: 'text-3xl · 32/38 · 800', weight: 800 },
    { class: 'text-2xl', label: 'text-2xl · 24/32 · 700', weight: 700 },
    { class: 'text-xl', label: 'text-xl · 20/28 · 700', weight: 700 },
    { class: 'text-lg', label: 'text-lg · 16/24 · 600', weight: 600 },
    { class: 'text-base', label: 'text-base · 14/21 · 500', weight: 500 },
    { class: 'text-sm', label: 'text-sm · 13/18 · 500', weight: 500 },
    { class: 'text-xs', label: 'text-xs · 12/16 · 600', weight: 600 },
  ];

  protected readonly spacingScale = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64];

  protected toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }
}
