import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { DossierService } from '../data/dossier.service';
import { Dossier, DossierFilter } from '../../../core/models/dossier/dossier.model';
import { DOSSIER_STATUS_LABELS, AppRouteData } from '../../../core/config/route-data.types';
import { dossierStatusVariant } from '../../../core/utils/status-variant.util';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { ImportExportService } from '../../admin/import-export/data/import-export.service';
import { downloadBlob } from '../../../core/utils/download-blob.util';

/** Dossier row with client/vehicle names resolved up front — never looked up imperatively at render time (see load(), and the NG0100 bug this avoids in vehicle-list). */
interface DossierRow extends Dossier {
  clientName: string;
  vehicleLabel: string;
  processTemplateLabel: string;
}

@Component({
  selector: 'app-dossier-list',
  imports: [RouterLink, DatePipe, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsPaginationComponent],
  templateUrl: './dossier-list.component.html',
  styleUrl: './dossier-list.component.scss',
})
export class DossierListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly dossierService = inject(DossierService);
  private readonly importExportService = inject(ImportExportService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  protected readonly rows = signal<DossierRow[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly title = signal('Dossiers');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly statusVariant = dossierStatusVariant;

  /** Fixed-length placeholder array for skeleton rows/cards while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  private filter: DossierFilter = { page: 1, per_page: 10 };

  ngOnInit(): void {
    const data = this.route.snapshot.data as AppRouteData;
    this.title.set(data.title ?? 'Dossiers');
    this.filter = { ...this.filter, status: data.dossierStatus };

    this.load();
  }

  protected statusLabel(status: string): string {
    return DOSSIER_STATUS_LABELS[status as keyof typeof DOSSIER_STATUS_LABELS]?.label ?? status;
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  }

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected onSortFieldChange(field: string): void {
    this.sortField.set(field || null);
    this.sortDirection.set('asc');
    this.filter = { ...this.filter, sort: field || undefined, direction: field ? 'asc' : undefined, page: 1 };
    this.load();
  }

  protected toggleSortDirection(): void {
    const next = this.sortDirection() === 'asc' ? 'desc' : 'asc';
    this.sortDirection.set(next);
    this.filter = { ...this.filter, direction: next };
    this.load();
  }

  protected onExportExcel(): void {
    this.importExportService.exportData('dossiers', this.filter).subscribe((blob) => {
      downloadBlob(blob, 'dossiers_export.xlsx');
    });
  }

  protected onExportAll(): void {
    this.importExportService.exportData('dossiers', {}, true).subscribe((blob) => {
      downloadBlob(blob, 'dossiers_export.xlsx');
    });
  }

  protected deleteDossier(dossier: Dossier): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer le dossier',
        message: `Supprimer le dossier "${dossier.reference}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.dossierService.delete(dossier.id).subscribe(() => {
          this.notifications.success('Dossier supprimé.');
          this.load();
        });
      });
  }

  private load(): void {
    this.loading.set(true);
    // Client/vehicle/processTemplate come straight from the eager-loaded resource
    // fields (see DossierController@index) — no separate bulk fetches needed.
    this.dossierService.list(this.filter).subscribe({
      next: (dossiers) => {
        this.rows.set(
          dossiers.data.map((d) => ({
            ...d,
            clientName: d.client?.displayName ?? `Client #${d.clientId}`,
            vehicleLabel: d.vehicle ? `${d.vehicle.marque} ${d.vehicle.modele}` : `Véhicule #${d.vehicleId}`,
            processTemplateLabel: d.processTemplate?.label ?? `Modèle #${d.processTemplateId}`,
          }))
        );
        this.meta.set(dossiers.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
