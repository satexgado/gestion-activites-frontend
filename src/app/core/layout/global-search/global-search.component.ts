import { Component, ElementRef, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { ClientService } from '../../../features/clients/data/client.service';
import { VehicleService } from '../../../features/vehicles/data/vehicle.service';
import { DossierService } from '../../../features/dossiers/data/dossier.service';
import { ProcessTemplateService } from '../../../features/process-templates/data/process-template.service';
import { Client } from '../../models/client/client.model';
import { Vehicle } from '../../models/vehicle/vehicle.model';
import { Dossier } from '../../models/dossier/dossier.model';
import { DOSSIER_STATUS_LABELS } from '../../config/route-data.types';
import { dossierStatusVariant } from '../../utils/status-variant.util';
import { clientDisplayName } from '../../utils/client-display-name.util';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../../environments/environment';
import { CommandDefinition, buildCommandDefinitions } from './command-definitions';
import { EntityViewItem } from '../../models/entity-view-item.model';

interface SearchResults {
  clients: Client[];
  vehicles: Vehicle[];
  dossiers: Dossier[];
}

interface CommandPaletteSuggestions {
  lastViewed: EntityViewItem | null;
  mostViewed: EntityViewItem | null;
  mostUsedCommand: { actionSlug: string } | null;
}

const EMPTY_RESULTS: SearchResults = { clients: [], vehicles: [], dossiers: [] };
const MIN_QUERY_LENGTH = 2;
const RESULTS_PER_GROUP = 5;

/**
 * Global cross-entity search — the topbar search input used to be a plain
 * inert <input> (no binding, no handler at all). Fans out to the 3 existing
 * list endpoints in parallel (each already supports `search` server-side —
 * see ClientController/VehicleController/DossierController) rather than
 * introducing a new backend aggregate-search endpoint.
 */
@Component({
  selector: 'app-global-search',
  imports: [DsBadgeComponent],
  templateUrl: './global-search.component.html',
  styleUrl: './global-search.component.scss',
})
export class GlobalSearchComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly dossierService = inject(DossierService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  @ViewChild('input') private readonly inputRef!: ElementRef<HTMLInputElement>;

  protected readonly query = signal('');
  protected readonly open = signal(false);
  protected readonly loading = signal(false);
  protected readonly results = signal<SearchResults>(EMPTY_RESULTS);
  protected readonly statusVariant = dossierStatusVariant;

  private readonly allCommands = buildCommandDefinitions().filter((c) => this.isCommandVisible(c));

  protected readonly matchedCommands = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (q.length < MIN_QUERY_LENGTH) {
      return [];
    }
    return this.allCommands.filter((c) => c.label.toLowerCase().includes(q));
  });

  protected readonly suggestions = signal<CommandPaletteSuggestions | null>(null);
  private suggestionsFetched = false;

  private processTemplateLabels = new Map<number, string>();

  private readonly queryChanges = new Subject<string>();

  constructor() {
    this.queryChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((value) => {
          if (value.trim().length < MIN_QUERY_LENGTH) {
            this.loading.set(false);
            return of(EMPTY_RESULTS);
          }
          this.loading.set(true);
          return forkJoin({
            clients: this.clientService.list({ search: value, per_page: RESULTS_PER_GROUP }),
            vehicles: this.vehicleService.list({ search: value, per_page: RESULTS_PER_GROUP }),
            dossiers: this.dossierService.list({ search: value, per_page: RESULTS_PER_GROUP }),
          }).pipe(
            switchMap(({ clients, vehicles, dossiers }) =>
              of({ clients: clients.data, vehicles: vehicles.data, dossiers: dossiers.data })
            )
          );
        })
      )
      .subscribe((results) => {
        this.results.set(results);
        this.loading.set(false);
      });
  }

  ngOnInit(): void {
    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => {
      this.processTemplateLabels = new Map(response.data.map((p) => [p.id, p.label]));
    });
  }

  protected processTemplateLabel(processTemplateId: number): string {
    return this.processTemplateLabels.get(processTemplateId) ?? `Modèle #${processTemplateId}`;
  }

  protected hasResults(): boolean {
    const r = this.results();
    return r.clients.length > 0 || r.vehicles.length > 0 || r.dossiers.length > 0 || this.matchedCommands().length > 0;
  }

  protected readonly clientLabel = clientDisplayName;

  protected vehicleLabel(vehicle: Vehicle): string {
    return `${vehicle.marque} ${vehicle.modele}`;
  }

  protected dossierStatusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  /** The "most used command" suggestion — resolved from the backend's actionSlug against our own static command list. */
  protected mostUsedCommandDefinition(): CommandDefinition | null {
    const slug = this.suggestions()?.mostUsedCommand?.actionSlug;
    if (!slug) {
      return null;
    }
    return this.allCommands.find((c) => c.key === slug) ?? null;
  }

  protected suggestionIcon(type: 'client' | 'vehicle' | 'dossier'): string {
    return { client: 'fas fa-user', vehicle: 'fas fa-car', dossier: 'fas fa-folder-open' }[type];
  }

  protected onInput(value: string): void {
    this.query.set(value);
    this.open.set(true);
    this.queryChanges.next(value);
  }

  protected onFocus(): void {
    this.open.set(true);
    this.fetchSuggestionsOnce();
  }

  protected navigateTo(path: (string | number)[]): void {
    this.close();
    this.router.navigate(path);
  }

  protected close(): void {
    this.open.set(false);
  }

  private fetchSuggestionsOnce(): void {
    if (this.suggestionsFetched) {
      return;
    }
    this.suggestionsFetched = true;
    this.http
      .get<CommandPaletteSuggestions>(`${this.apiUrl}/command-palette/suggestions`)
      .subscribe((s) => this.suggestions.set(s));
  }

  private isCommandVisible(c: CommandDefinition): boolean {
    return (
      (!c.roles?.length || this.authService.hasRole(c.roles)) &&
      (!c.permissions?.length || this.authService.hasAnyPermission(c.permissions)) &&
      (!c.requiresFullAccess || this.authService.isFullAccess)
    );
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onGlobalKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.inputRef.nativeElement.focus();
      this.onFocus();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.close();
  }
}
