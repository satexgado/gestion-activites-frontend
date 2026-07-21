import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { PortalFichierService } from '../data/portal-fichier.service';
import { PortalVehicleService } from '../data/portal-vehicle.service';
import { Fichier, FichierFilter } from '../../../core/models/fichier/fichier.model';
import { Vehicle } from '../../../core/models/vehicle/vehicle.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { formatBytes } from '../../../core/utils/file-size.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { NotificationService } from '../../../core/services/notification.service';
import { EmptyStateComponent } from '../../../shared';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';

/**
 * "Documents" — the client's own coffre-fort, one entry per physical file
 * (see FIC-4/PortalFichierController). Read-only (no rename/delete on the
 * portal side, plan §5) but surfaces the same "réutilisé sur N dossiers/
 * véhicules" signal already computed server-side (usagesCount, PORTAIL-5).
 */
@Component({
  selector: 'app-portal-documents',
  imports: [DatePipe, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsPaginationComponent],
  templateUrl: './portal-documents.component.html',
  styleUrl: './portal-documents.component.scss',
})
export class PortalDocumentsComponent implements OnInit {
  private readonly portalFichierService = inject(PortalFichierService);
  private readonly portalVehicleService = inject(PortalVehicleService);
  private readonly notifications = inject(NotificationService);

  protected readonly rows = signal<Fichier[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly selectedVehicleId = signal<number | null>(null);
  protected readonly search = signal('');
  protected readonly formatBytes = formatBytes;

  private filter: FichierFilter = { page: 1, per_page: 15 };

  ngOnInit(): void {
    this.load();
    this.portalVehicleService.list().subscribe((vehicles) => this.vehicles.set(vehicles));
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.filter = { ...this.filter, search: value, page: 1 };
    this.load();
  }

  protected onVehicleFilterChange(value: string): void {
    this.selectedVehicleId.set(value ? Number(value) : null);
    this.filter = { ...this.filter, vehicle_id: value ? Number(value) : undefined, page: 1 };
    this.load();
  }

  protected onPageChange(page: number): void {
    this.filter = { ...this.filter, page };
    this.load();
  }

  protected fileIcon(mimeType: string): string {
    if (mimeType.startsWith('image/')) {
      return 'fas fa-file-image';
    }
    if (mimeType === 'application/pdf') {
      return 'fas fa-file-pdf';
    }
    return 'fas fa-file';
  }

  protected downloadFichier(fichier: Fichier): void {
    this.portalFichierService.fetchBlob(fichier.id).subscribe({
      next: (blob) => downloadBlob(blob, fichier.nomOriginal),
      error: () => this.notifications.error('Impossible de télécharger ce fichier.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.portalFichierService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notifications.error('Impossible de charger vos documents.');
      },
    });
  }
}
