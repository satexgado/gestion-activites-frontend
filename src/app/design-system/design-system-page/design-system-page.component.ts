import { Component, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { DsBadgeComponent, DsBadgeVariant } from '../ui/ds-badge/ds-badge.component';
import { DsCardComponent } from '../ui/ds-card/ds-card.component';
import { DsAccordionComponent, DsAccordionVariant } from '../ui/ds-accordion/ds-accordion.component';
import {
  DsSearchableSelectComponent,
  SearchableSelectOption,
  SearchableSelectSuggestions,
} from '../ui/ds-searchable-select/ds-searchable-select.component';
import { DsCheckboxGroupComponent } from '../ui/ds-checkbox-group/ds-checkbox-group.component';
import { DsDropdownMenuComponent } from '../ui/ds-dropdown-menu/ds-dropdown-menu.component';
import { DOCUMENT_EXTENSION_GROUPS } from '../../core/config/document-extension-groups';
import { normalizeForSearch } from '../../core/utils/normalize-for-search.util';

interface ColorSwatch {
  token: string;
  label: string;
}

interface StatusSample {
  variant: DsBadgeVariant;
  label: string;
}

interface AccordionDemoGroup {
  label: string;
  items: string[];
}

interface AccordionDemoVariant {
  variant: DsAccordionVariant;
  title: string;
  description: string;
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
  imports: [
    DsBadgeComponent,
    DsCardComponent,
    DsAccordionComponent,
    DsSearchableSelectComponent,
    DsCheckboxGroupComponent,
    DsDropdownMenuComponent,
    FormsModule,
    JsonPipe,
  ],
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

  // ---- ds-searchable-select demo data — a fake "client" catalog large enough
  // to show filtering/debounce/spinner behavior without a real API. ----
  protected readonly demoStatusOptions: SearchableSelectOption[] = [
    { id: 'brouillon', label: 'Brouillon' },
    { id: 'en_cours', label: 'En cours' },
    { id: 'attente_client', label: 'Attente client' },
    { id: 'attente_admin', label: 'Attente admin' },
    { id: 'finalise', label: 'Finalisé' },
    { id: 'annule', label: 'Annulé' },
    { id: 'rejete', label: 'Rejeté' },
  ];

  private readonly demoClients: SearchableSelectOption[] = [
    { id: 1, label: 'Dupont Jean' },
    { id: 2, label: 'Lefebvre Marie' },
    { id: 3, label: 'Benali Ahmed' },
    { id: 4, label: 'Ndiaye Fatou' },
    { id: 5, label: 'Éric Désérable' },
    { id: 6, label: 'Garage Moderne SAS' },
    { id: 7, label: 'Transport Rapide SARL' },
    { id: 8, label: 'Amélie Côté' },
    { id: 9, label: 'René Larivière' },
    { id: 10, label: 'Zoé Béranger' },
  ];

  /** Simulated server search — 400ms artificial latency so the spinner is actually visible in the demo. */
  protected demoClientSearch = (query: string): Observable<SearchableSelectOption[]> => {
    const q = normalizeForSearch(query);
    return of(this.demoClients.filter((c) => normalizeForSearch(c.label).includes(q))).pipe(delay(400));
  };

  /** Simulated suggestions endpoint — fixed récents/fréquents split, 300ms artificial latency. */
  protected demoClientSuggestions = (): Observable<SearchableSelectSuggestions> =>
    of({
      recents: this.demoClients.slice(0, 3),
      frequents: [this.demoClients[3], this.demoClients[5], this.demoClients[7]],
    }).pipe(delay(300));

  /** Synthetic 150-entry dataset — big enough to actually exercise pagination/exhaustion (ALL_PAGE_SIZE=100 in the component), unlike the 10-entry demoClients used for search/suggestions above. */
  private readonly demoClientsAll: SearchableSelectOption[] = Array.from({ length: 150 }, (_, i) => ({
    id: 1000 + i,
    label: `Client démo ${i + 1}`,
  }));

  /** Simulated "Tous" pagination — mirrors loadPage(offset, limit); real screens page through ClientService.list({ page, per_page }). 250ms artificial latency per page. */
  protected demoClientLoadAll = (offset: number, limit: number): Observable<SearchableSelectOption[]> =>
    of(this.demoClientsAll.slice(offset, offset + limit)).pipe(delay(250));

  // ---- ds-accordion demo — same shape/content as the real "Rapports par défaut" grouping
  // (see default-reports-section.component.ts) so the 4 variants below are judged against
  // context close to their actual future use, not generic Lorem Ipsum. ----
  protected readonly accordionDemoGroups: AccordionDemoGroup[] = [
    {
      label: 'Volume & statut',
      items: ['Dossiers par statut', 'Évolution des dossiers créés par mois', 'Dossiers actifs vs finalisés par modèle'],
    },
    {
      label: 'Facturation / Finances',
      items: ["Chiffre d'affaires par mois", "Chiffre d'affaires par client (top 10)", 'Montant restant dû par modèle de démarche'],
    },
    {
      label: 'Véhicules',
      items: ['Véhicules par marque', 'Véhicules par type'],
    },
  ];

  protected readonly accordionDemoVariants: AccordionDemoVariant[] = [
    { variant: 'card', title: 'Carte', description: 'Bloc bordé avec ombre légère — reprend le langage visuel de ds-card.' },
    { variant: 'minimal', title: 'Minimal', description: 'Aucun fond ni bordure, juste un séparateur — le plus léger visuellement.' },
    { variant: 'filled', title: 'Rempli', description: "En-tête à fond teinté — sépare fortement les groupes entre eux." },
    { variant: 'accent', title: 'Accent', description: 'Comme Minimal, avec une barre de couleur discrète sur le bord gauche.' },
  ];

  // ---- ds-checkbox-group demo — same catalogue used for real on document-type-form. ----
  protected readonly extensionGroups = DOCUMENT_EXTENSION_GROUPS;

  protected readonly selectedExtensions = signal<string[]>(['pdf', 'jpg']);
}
