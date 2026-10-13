import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { debouncedAction } from '../../../../core/utils/debounced-action.util';
import { Subscription } from 'rxjs';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { PreviewDrawerComponent } from '../../../../shared/ui/preview-drawer/preview-drawer.component';
import { UserLinkIconComponent } from '../../../../shared/ui/user-link-icon/user-link-icon.component';
import { DossierAssignmentService } from '../data/dossier-assignment.service';
import { DossierAssignment, DossierAssignmentFilter } from '../../../../core/models/admin/dossier-assignment.model';
import { PaginationMeta } from '../../../../core/models/common/pagination.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { DOSSIER_STATUS_LABELS } from '../../../../core/config/route-data.types';
import { dossierStatusVariant } from '../../../../core/utils/status-variant.util';
import { DossierService } from '../../../dossiers/data/dossier.service';
import { ClientService } from '../../../clients/data/client.service';
import { VehicleService } from '../../../vehicles/data/vehicle.service';
import { ProcessTemplateService } from '../../../process-templates/data/process-template.service';
import { Dossier } from '../../../../core/models/dossier/dossier.model';
import { Client } from '../../../../core/models/client/client.model';
import { Vehicle } from '../../../../core/models/vehicle/vehicle.model';
import { vehicleTypeLabel } from '../../../../core/utils/vehicle-type.util';
import { clientDisplayName } from '../../../../core/utils/client-display-name.util';
import { clientAccountStatus } from '../../../../core/utils/client-account-status.util';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../../design-system/ui/ds-pagination/ds-pagination.component';
import { ScrollMemoryService } from '../../../../core/services/scroll-memory.service';

type PreviewKind = 'dossier' | 'client' | 'vehicle' | null;

@Component({
  selector: 'app-dossier-assignment-list',
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    EmptyStateComponent,
    PreviewDrawerComponent,
    DsCardComponent,
    DsBadgeComponent,
    DsPaginationComponent,
    UserLinkIconComponent,
  ],
  templateUrl: './dossier-assignment-list.component.html',
  styleUrl: './dossier-assignment-list.component.scss',
})
export class DossierAssignmentListComponent implements OnInit, OnDestroy {
  private readonly assignmentService = inject(DossierAssignmentService);
  private readonly dossierService = inject(DossierService);
  private readonly clientService = inject(ClientService);
  private readonly vehicleService = inject(VehicleService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly notifications = inject(NotificationService);
  private readonly scrollMemory = inject(ScrollMemoryService);
  private static readonly SCROLL_KEY = 'dossier-assignment-list';

  protected readonly statusVariant = dossierStatusVariant;
  protected readonly vehicleTypeLabel = vehicleTypeLabel;
  protected readonly clientDisplayName = clientDisplayName;
  protected readonly clientAccountStatus = clientAccountStatus;

  private processTemplateLabels = new Map<number, string>();

  protected readonly rows = signal<DossierAssignment[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly assigneeFilter = signal('');
  protected readonly statusFilter = signal('');
  protected readonly assignableUsers = signal<{ id: number; name: string }[]>([]);

  /** Fixed-length placeholder array for skeleton rows while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  protected readonly previewKind = signal<PreviewKind>(null);
  protected readonly previewLoading = signal(false);
  protected readonly previewDossier = signal<Dossier | null>(null);
  protected readonly previewClient = signal<Client | null>(null);
  protected readonly previewVehicle = signal<Vehicle | null>(null);

  private filter: DossierAssignmentFilter = { page: 1, per_page: 10 };

  ngOnInit(): void {
    // Loaded together (forkJoin), not as two independent subscriptions: the
    // assignee <select>'s [value] binding needs its matching <option>
    // (from assignableUsers) already in the DOM the moment rows first
    // render, otherwise the browser can't match it and silently falls back
    // to "Non assigné" — same class of bug as the client-list Filtres
    // select fixed earlier (native <select> + async-populated <option>s).
    this.loading.set(true);
    const emptyMeta = { current_page: 1, last_page: 1, per_page: 0, total: 0 };
    forkJoin({
      dossiers: this.assignmentService.list(this.filter),
      // Narrow id+name endpoint — still caught defensively (any transient failure) so it degrades
      // the assignee dropdown instead of blanking the whole dossier list below.
      users: this.assignmentService.assignees().pipe(catchError(() => of({ data: [] as { id: number; name: string }[] }))),
      processTemplates: this.processTemplateService.list({ per_page: 100 }).pipe(catchError(() => of({ data: [], meta: emptyMeta }))),
    }).subscribe({
      next: ({ dossiers, users, processTemplates }) => {
        this.assignableUsers.set(users.data);
        this.processTemplateLabels = new Map(processTemplates.data.map((p) => [p.id, p.label]));
        this.rows.set(dossiers.data);
        this.meta.set(dossiers.meta);
        this.loading.set(false);
        const savedScrollTop = this.scrollMemory.restore(DossierAssignmentListComponent.SCROLL_KEY);
        if (savedScrollTop !== null) {
          setTimeout(() => window.scrollTo({ top: savedScrollTop }));
        }
      },
      error: () => this.loading.set(false),
    });
  }

  /** Bloc I — remembers scroll position for up to 10 minutes so returning from a detail screen doesn't reset to the top. */
  ngOnDestroy(): void {
    this.scrollMemory.save(DossierAssignmentListComponent.SCROLL_KEY, window.scrollY);
  }

  protected processTemplateLabel(processTemplateId: number): string {
    return this.processTemplateLabels.get(processTemplateId) ?? `Modèle #${processTemplateId}`;
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.runSearch();
  }

  /** One request ~250 ms after the last keystroke, not one per keystroke. */
  private readonly runSearch = debouncedAction(() => {
    const value = this.search();
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  });

  protected onAssigneeFilterChange(value: string): void {
    this.assigneeFilter.set(value);
    this.filter = {
      ...this.filter,
      assignee_id: value === '' ? undefined : value === 'unassigned' ? 'unassigned' : Number(value),
      page: 1,
    };
    this.load();
  }

  protected onStatusFilterChange(value: string): void {
    this.statusFilter.set(value);
    this.filter = { ...this.filter, status: value || undefined, page: 1 };
    this.load();
  }

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected openDossierPreview(dossierId: number): void {
    this.previewKind.set('dossier');
    this.previewLoading.set(true);
    this.previewDossier.set(null);
    this.dossierService.get(dossierId).subscribe({
      next: (dossier) => {
        this.previewDossier.set(dossier);
        this.previewLoading.set(false);
      },
      error: () => {
        this.previewLoading.set(false);
        this.notifications.error('Impossible de charger l\'aperçu du dossier.');
        this.previewKind.set(null);
      },
    });
  }

  protected openClientPreview(clientId: number): void {
    this.previewKind.set('client');
    this.previewLoading.set(true);
    this.previewClient.set(null);
    this.clientService.get(clientId).subscribe({
      next: (client) => {
        this.previewClient.set(client);
        this.previewLoading.set(false);
      },
      error: () => {
        this.previewLoading.set(false);
        this.notifications.error('Impossible de charger l\'aperçu du client.');
        this.previewKind.set(null);
      },
    });
  }

  protected openVehiclePreview(vehicleId: number): void {
    this.previewKind.set('vehicle');
    this.previewLoading.set(true);
    this.previewVehicle.set(null);
    this.vehicleService.get(vehicleId).subscribe({
      next: (vehicle) => {
        this.previewVehicle.set(vehicle);
        this.previewLoading.set(false);
      },
      error: () => {
        this.previewLoading.set(false);
        this.notifications.error('Impossible de charger l\'aperçu du véhicule.');
        this.previewKind.set(null);
      },
    });
  }

  protected closePreview(): void {
    this.previewKind.set(null);
  }

  protected onReassign(dossier: DossierAssignment, assigneeId: number | null): void {
    this.assignmentService.reassign(dossier.id, assigneeId).subscribe({
      next: (updated) => {
        this.rows.update((rows) => rows.map((r) => (r.id === updated.id ? updated : r)));
        this.notifications.success('Assignation mise à jour.');
      },
      error: (err) => {
        this.notifications.error(err?.error?.message ?? 'Assignation impossible.');
        this.load();
      },
    });
  }

  private loadSub?: Subscription;

  private load(): void {
    this.loading.set(true);
    this.loadSub?.unsubscribe();
    this.loadSub = this.assignmentService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
