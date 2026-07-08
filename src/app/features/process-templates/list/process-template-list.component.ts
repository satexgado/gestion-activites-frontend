import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { ProcessTemplateService } from '../data/process-template.service';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { ProcessTemplateFilter } from '../../../core/models/process-template/process-template-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { NotificationService } from '../../../core/services/notification.service';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';

@Component({
  selector: 'app-process-template-list',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsPaginationComponent],
  templateUrl: './process-template-list.component.html',
  styleUrl: './process-template-list.component.scss',
})
export class ProcessTemplateListComponent implements OnInit {
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly notifications = inject(NotificationService);

  protected readonly rows = signal<ProcessTemplate[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');

  private filter: ProcessTemplateFilter = { page: 1, per_page: 10 };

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

  protected deleteProcessTemplate(processTemplate: ProcessTemplate): void {
    if (!window.confirm(`Supprimer le modèle "${processTemplate.label}" ?`)) {
      return;
    }
    this.processTemplateService.delete(processTemplate.id).subscribe(() => {
      this.notifications.success('Modèle de processus supprimé.');
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.processTemplateService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
