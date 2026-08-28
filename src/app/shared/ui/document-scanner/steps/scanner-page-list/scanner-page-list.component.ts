import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ScanPage } from '../../models/scanner.types';
import { ImageLightboxComponent } from '../../../../../shared/ui/image-lightbox/image-lightbox.component';
import { ConfirmDialogService } from '../../../confirm-dialog/confirm-dialog.service';

interface PageThumbnail {
  id: string;
  src: string;
  canvas: HTMLCanvasElement;
}

@Component({
  selector: 'app-scanner-page-list',
  standalone: true,
  imports: [ImageLightboxComponent],
  templateUrl: './scanner-page-list.component.html',
  styleUrl: './scanner-page-list.component.scss',
})
export class ScannerPageListComponent {
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly pages = input.required<ScanPage[]>();
  readonly maxPages = input(20);

  readonly pageRemoved = output<string>();
  readonly pageMoved = output<{ id: string; direction: 'up' | 'down' }>();
  readonly addPageRequested = output<void>();
  readonly continueRequested = output<void>();

  protected readonly thumbnails = computed<PageThumbnail[]>(() =>
    this.pages().map((page) => {
      const canvas = page.previewCanvas ?? page.warpedCanvas ?? page.sourceCanvas;
      return { id: page.id, canvas, src: canvas.toDataURL('image/jpeg', 0.7) };
    })
  );

  protected readonly canAddPage = computed(() => this.pages().length < this.maxPages());

  protected readonly lightboxOpen = signal(false);
  protected readonly lightboxSrc = signal<string | null>(null);

  protected openLightbox(thumb: PageThumbnail): void {
    this.lightboxSrc.set(thumb.canvas.toDataURL('image/jpeg', 0.92));
    this.lightboxOpen.set(true);
  }

  /** Une page a demandé capture + recadrage + choix de filtre — jamais supprimée sans confirmation, contrairement au reste de l'app où c'est déjà systématique. */
  protected confirmRemovePage(pageId: string, index: number): void {
    this.confirmDialog
      .confirm({
        title: 'Supprimer cette page ?',
        message: `La page ${index + 1} et son recadrage seront perdus. Cette action est irréversible.`,
        danger: true,
      })
      .subscribe((confirmed) => {
        if (confirmed) this.pageRemoved.emit(pageId);
      });
  }
}
