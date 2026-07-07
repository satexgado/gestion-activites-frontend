import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataTableComponent, EmptyStateComponent, SortChange, TableColumn } from '../../../shared';
import { DocumentTypeService } from '../data/document-type.service';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { DocumentTypeFilter } from '../../../core/models/document-type/document-type-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-document-type-list',
  imports: [RouterLink, DataTableComponent, EmptyStateComponent],
  templateUrl: './document-type-list.component.html',
  styleUrl: './document-type-list.component.scss',
})
export class DocumentTypeListComponent implements OnInit {
  private readonly documentTypeService = inject(DocumentTypeService);
  private readonly notifications = inject(NotificationService);

  protected readonly rows = signal<DocumentType[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');

  private filter: DocumentTypeFilter = { page: 1, per_page: 10 };

  protected readonly columns: TableColumn<DocumentType>[] = [
    { key: 'code', label: 'Code', sortable: true },
    { key: 'label', label: 'Libellé', sortable: true },
    { key: 'obligatoire', label: 'Obligatoire', value: (row) => (row.obligatoire ? 'Oui' : 'Non') },
    { key: 'extensionsAutorisees', label: 'Extensions', value: (row) => row.extensionsAutorisees.join(', ') },
    { key: 'tailleMaxMo', label: 'Taille max (Mo)', sortable: true },
    { key: 'actif', label: 'Statut', value: (row) => (row.actif ? 'Actif' : 'Inactif') },
  ];

  ngOnInit(): void {
    this.load();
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

  protected onSortChange(change: SortChange): void {
    this.filter = { ...this.filter, sort: change.sort, direction: change.direction };
    this.load();
  }

  protected deleteDocumentType(documentType: DocumentType): void {
    if (!window.confirm(`Supprimer le type de document "${documentType.label}" ?`)) {
      return;
    }
    this.documentTypeService.delete(documentType.id).subscribe(() => {
      this.notifications.success('Type de document supprimé.');
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.documentTypeService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
