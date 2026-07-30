import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { EmptyStateComponent, PreviewDrawerComponent } from '../../../shared';
import { FichierService } from '../data/fichier.service';
import { ClientService } from '../../clients/data/client.service';
import { DocumentTypeService } from '../../document-types/data/document-type.service';
import { Fichier, FichierFilter } from '../../../core/models/fichier/fichier.model';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { formatBytes } from '../../../core/utils/file-size.util';
import { clientDisplayName } from '../../../core/utils/client-display-name.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { UndoToastService } from '../../../shared/ui/undo-toast/undo-toast.service';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';
import { DsSearchableSelectComponent, SearchableSelectOption } from '../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { ScrollMemoryService } from '../../../core/services/scroll-memory.service';

interface DeleteBlockedUsage {
  dossierDocumentId: number;
  dossierId: number;
  dossierReference: string;
  documentTypeLabel?: string;
}

/**
 * "Bibliothèque de fichiers" (plan Bloc 2) — global list of every client's
 * library file, styled like Liste clients/Dossiers: table in a ds-card,
 * toolbar with search/filters/sort, table→stacked-cards collapse at 768px.
 * Row click opens a detail drawer (aperçu, usages, rename, guarded delete).
 */
@Component({
  selector: 'app-fichier-list',
  imports: [
    RouterLink,
    DatePipe,
    ReactiveFormsModule,
    EmptyStateComponent,
    PreviewDrawerComponent,
    DsCardComponent,
    DsBadgeComponent,
    DsPaginationComponent,
    DsSearchableSelectComponent,
  ],
  templateUrl: './fichier-list.component.html',
  styleUrl: './fichier-list.component.scss',
})
export class FichierListComponent implements OnInit, OnDestroy {
  private readonly fichierService = inject(FichierService);
  private readonly clientService = inject(ClientService);
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly undoToast = inject(UndoToastService);
  private readonly scrollMemory = inject(ScrollMemoryService);
  private static readonly SCROLL_KEY = 'fichier-list';

  @ViewChild('filtersRef') private readonly filtersRef?: ElementRef<HTMLElement>;

  protected readonly rows = signal<Fichier[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly filtersOpen = signal(false);
  protected readonly mimeFilter = signal<'' | 'image' | 'pdf' | 'autre'>('');
  protected readonly clientFilter = signal<number | ''>('');
  protected readonly documentTypeFilter = signal<number | ''>('');
  protected readonly activeFilterCount = computed(
    () => (this.mimeFilter() ? 1 : 0) + (this.clientFilter() ? 1 : 0) + (this.documentTypeFilter() ? 1 : 0)
  );

  protected readonly documentTypes = signal<DocumentType[]>([]);
  protected readonly displayName = clientDisplayName;
  protected readonly formatBytes = formatBytes;

  /** Drives ds-searchable-select via its ControlValueAccessor — this filter isn't part of a real form, just the simplest way to interop with a CVA-based component from a plain template. */
  protected readonly clientFilterControl = new FormControl<number | null>(null);

  /** Client is a long/growing list — debounced server search instead of a full preload. No suggestions: "récents/fréquents" doesn't map to "which client's files to filter by right now" in a list filter. */
  protected readonly clientSearch = (query: string): Observable<SearchableSelectOption[]> =>
    this.clientService
      .list({ search: query, per_page: 20 })
      .pipe(map((response) => response.data.map((c) => ({ id: c.id, label: clientDisplayName(c) }))));

  /** Lazy "Tous" page for the Client filter — same alphabetical default order as the rest of the app's client list. */
  protected readonly clientLoadAll = (offset: number, limit: number): Observable<SearchableSelectOption[]> =>
    this.clientService
      .list({ page: Math.floor(offset / limit) + 1, per_page: limit })
      .pipe(map((response) => response.data.map((c) => ({ id: c.id, label: clientDisplayName(c) }))));

  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  private filter: FichierFilter = { page: 1, per_page: 15 };

  // Detail drawer state.
  protected readonly previewOpen = signal(false);
  protected readonly previewLoading = signal(false);
  protected readonly previewFichier = signal<Fichier | null>(null);
  protected readonly renaming = signal(false);
  protected readonly renameControl = new FormControl('', { nonNullable: true });
  protected readonly deleteBlockedUsages = signal<DeleteBlockedUsage[] | null>(null);

  ngOnInit(): void {
    this.load(true);
    this.documentTypeService.list({ per_page: 100 }).subscribe((response) => this.documentTypes.set(response.data));

    this.clientFilterControl.valueChanges.subscribe((id) => {
      this.clientFilter.set(id ?? '');
      this.applyFilters();
    });
  }

  /** Bloc I — remembers scroll position for up to 10 minutes so returning from a detail screen doesn't reset to the top. */
  ngOnDestroy(): void {
    this.scrollMemory.save(FichierListComponent.SCROLL_KEY, window.scrollY);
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

  protected toggleFiltersPanel(): void {
    this.filtersOpen.update((v) => !v);
  }

  protected onMimeFilterChange(value: string): void {
    this.mimeFilter.set(value as '' | 'image' | 'pdf' | 'autre');
    this.applyFilters();
  }

  protected onDocumentTypeFilterChange(value: string): void {
    this.documentTypeFilter.set(value ? Number(value) : '');
    this.applyFilters();
  }

  protected clearFilters(): void {
    this.mimeFilter.set('');
    this.clientFilter.set('');
    this.clientFilterControl.setValue(null, { emitEvent: false });
    this.documentTypeFilter.set('');
    this.applyFilters();
  }

  private applyFilters(): void {
    this.filter = {
      ...this.filter,
      mime_family: this.mimeFilter() || undefined,
      client_id: this.clientFilter() || undefined,
      document_type_id: this.documentTypeFilter() || undefined,
      page: 1,
    };
    this.load();
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (this.filtersOpen() && target instanceof Node && !this.filtersRef?.nativeElement.contains(target)) {
      this.filtersOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.filtersOpen.set(false);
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

  protected openPreview(fichier: Fichier): void {
    this.previewOpen.set(true);
    this.previewLoading.set(true);
    this.renaming.set(false);
    this.deleteBlockedUsages.set(null);
    this.fichierService.get(fichier.id).subscribe((full) => {
      this.previewFichier.set(full);
      this.previewLoading.set(false);
    });
  }

  protected closePreview(): void {
    this.previewOpen.set(false);
    this.previewFichier.set(null);
    this.renaming.set(false);
    this.deleteBlockedUsages.set(null);
  }

  protected startRename(): void {
    const fichier = this.previewFichier();
    if (!fichier) return;
    this.renameControl.setValue(fichier.nomOriginal);
    this.renaming.set(true);
  }

  protected cancelRename(): void {
    this.renaming.set(false);
  }

  protected submitRename(): void {
    const fichier = this.previewFichier();
    const nomOriginal = this.renameControl.value.trim();
    if (!fichier || !nomOriginal) return;
    this.fichierService.rename(fichier.id, nomOriginal).subscribe({
      next: (updated) => {
        this.previewFichier.set(updated);
        this.renaming.set(false);
        this.notifications.success('Fichier renommé.');
        this.load();
      },
      error: () => this.notifications.error('Impossible de renommer ce fichier.'),
    });
  }

  protected downloadFichier(fichier: Fichier): void {
    this.fichierService.fetchBlob(fichier.id).subscribe((blob) => downloadBlob(blob, fichier.nomOriginal));
  }

  /** Deletion (plan Bloc 4) — only reachable here, only when 0 usages remain; a 422 surfaces the blocking usages instead of failing silently. Soft-deleted with an Undo toast (Bloc A) — the physical file is only removed once the retention window passes. */
  protected deleteFichier(fichier: Fichier): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer le fichier',
        message: `Supprimer "${fichier.nomOriginal}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.fichierService.delete(fichier.id).subscribe({
          next: () => {
            this.closePreview();
            this.load();
            this.undoToast.showUndo(`${fichier.nomOriginal} supprimé`, () => {
              this.fichierService.restore(fichier.id).subscribe(() => this.load());
            });
          },
          error: (err) => {
            if (err.status === 422 && err.error?.usages) {
              this.deleteBlockedUsages.set(err.error.usages);
            } else {
              this.notifications.error('Impossible de supprimer ce fichier.');
            }
          },
        });
      });
  }

  private load(restoreScroll = false): void {
    this.loading.set(true);
    this.fichierService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
        if (restoreScroll) {
          const savedScrollTop = this.scrollMemory.restore(FichierListComponent.SCROLL_KEY);
          if (savedScrollTop !== null) {
            setTimeout(() => window.scrollTo({ top: savedScrollTop }));
          }
        }
      },
      error: () => this.loading.set(false),
    });
  }
}
