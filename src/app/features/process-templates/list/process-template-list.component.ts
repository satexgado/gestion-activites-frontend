import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../../shared';
import { ProcessTemplateService } from '../data/process-template.service';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { ProcessTemplateFilter } from '../../../core/models/process-template/process-template-filter.model';
import { PaginationMeta } from '../../../core/models/common/pagination.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/ui/confirm-dialog/confirm-dialog.service';
import { UndoToastService } from '../../../shared/ui/undo-toast/undo-toast.service';
import { Permission } from '../../../core/models/auth/permission.enum';
import { ScrollMemoryService } from '../../../core/services/scroll-memory.service';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';
import { DsBadgeComponent } from '../../../design-system/ui/ds-badge/ds-badge.component';
import { DsPaginationComponent } from '../../../design-system/ui/ds-pagination/ds-pagination.component';

@Component({
  selector: 'app-process-template-list',
  imports: [RouterLink, EmptyStateComponent, DsCardComponent, DsBadgeComponent, DsPaginationComponent],
  templateUrl: './process-template-list.component.html',
  styleUrl: './process-template-list.component.scss',
})
export class ProcessTemplateListComponent implements OnInit, OnDestroy {
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly notifications = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly undoToast = inject(UndoToastService);
  private readonly scrollMemory = inject(ScrollMemoryService);
  private static readonly SCROLL_KEY = 'process-template-list';
  protected readonly authService = inject(AuthService);
  protected readonly Permission = Permission;

  protected readonly rows = signal<ProcessTemplate[]>([]);
  protected readonly meta = signal<PaginationMeta | null>(null);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly sortField = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  /** Fixed-length placeholder array for skeleton rows while loading(). */
  protected readonly skeletonRows = Array.from({ length: 5 }, (_, i) => i);

  private filter: ProcessTemplateFilter = { page: 1, per_page: 10 };

  ngOnInit(): void {
    this.load(true);
  }

  /** Bloc I — remembers scroll position for up to 10 minutes so returning from a detail screen doesn't reset to the top. */
  ngOnDestroy(): void {
    this.scrollMemory.save(ProcessTemplateListComponent.SCROLL_KEY, window.scrollY);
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

  protected deleteProcessTemplate(processTemplate: ProcessTemplate): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer le modèle',
        message: `Supprimer le modèle "${processTemplate.label}" ?`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.processTemplateService.delete(processTemplate.id).subscribe(() => {
          this.load();
          this.undoToast.showUndo(`${processTemplate.label} supprimé`, () => {
            this.processTemplateService.restore(processTemplate.id).subscribe(() => this.load());
          });
        });
      });
  }

  private load(restoreScroll = false): void {
    this.loading.set(true);
    this.processTemplateService.list(this.filter).subscribe({
      next: (response) => {
        this.rows.set(response.data);
        this.meta.set(response.meta);
        this.loading.set(false);
        if (restoreScroll) {
          const savedScrollTop = this.scrollMemory.restore(ProcessTemplateListComponent.SCROLL_KEY);
          if (savedScrollTop !== null) {
            setTimeout(() => window.scrollTo({ top: savedScrollTop }));
          }
        }
      },
      error: () => this.loading.set(false),
    });
  }
}
