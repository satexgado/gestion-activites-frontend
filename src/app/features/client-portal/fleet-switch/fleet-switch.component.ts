import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** "Véhicules | Titulaires" segmented switch shown at the top of both screens on phones (the bottom bar has no tab for titulaires). */
@Component({
  selector: 'app-fleet-switch',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="fs" aria-label="Véhicules ou titulaires">
      <a routerLink="/portal/vehicules" routerLinkActive="fs__tab--active" class="fs__tab">Véhicules</a>
      <a routerLink="/portal/titulaires" routerLinkActive="fs__tab--active" class="fs__tab">Titulaires</a>
    </nav>
  `,
  styles: `
    .fs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-1);
      padding: var(--space-1);
      border-radius: var(--radius-lg);
      background: var(--color-sunken);
    }
    .fs__tab {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 40px;
      border-radius: var(--radius-md);
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
      font-weight: var(--font-weight-semibold);
      text-decoration: none;

      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 3px var(--focus-ring);
      }
    }
    .fs__tab--active {
      background: var(--color-surface);
      color: var(--color-text-primary);
      box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
    }
  `,
})
export class FleetSwitchComponent {}
