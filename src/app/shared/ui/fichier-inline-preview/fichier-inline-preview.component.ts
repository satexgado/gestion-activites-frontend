import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { FichierService } from '../../../features/fichiers/data/fichier.service';
import { Fichier } from '../../../core/models/fichier/fichier.model';
import { filePreviewKind, previewBlob } from '../../../core/utils/file-preview-kind.util';
import { downloadBlob } from '../../../core/utils/download-blob.util';
import { formatBytes } from '../../../core/utils/file-size.util';
import { fileIcon } from '../../../core/utils/file-icon.util';
import { ImageLightboxComponent } from '../image-lightbox/image-lightbox.component';

/**
 * Inline preview of a library file (image or PDF; any other type gets its name and a download
 * button). The blob goes through an authenticated download endpoint, never a public URL, and its
 * object URL is revoked as soon as the file changes or the component goes away.
 *
 * Two ways to use it: staff pass `fichierId` (metadata is fetched from the staff library); the
 * client portal passes `fichier` (a row of its own library — the staff metadata call is not
 * available to a client) together with `blobSource` (its own scoped download).
 */
@Component({
  selector: 'app-fichier-inline-preview',
  imports: [ImageLightboxComponent],
  templateUrl: './fichier-inline-preview.component.html',
  styleUrl: './fichier-inline-preview.component.scss',
})
export class FichierInlinePreviewComponent {
  private readonly fichierService = inject(FichierService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly fichierId = input<number | null>(null);
  /** Metadata already at hand — skips the staff-only metadata call. When set, it wins over `fichierId`. */
  readonly fichier = input<Fichier | null>(null);
  /** Where the bytes come from — defaults to the staff library. */
  readonly blobSource = input<((id: number) => Observable<Blob>) | null>(null);
  readonly allowDownload = input(true);

  protected readonly current = signal<Fichier | null>(null);
  protected readonly kind = signal<'image' | 'pdf' | null>(null);
  protected readonly imageUrl = signal<string | null>(null);
  protected readonly pdfUrl = signal<SafeResourceUrl | null>(null);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);
  protected readonly lightboxOpen = signal(false);

  protected readonly formatBytes = formatBytes;
  protected readonly fileIcon = fileIcon;

  private objectUrl: string | null = null;
  private requestToken = 0;

  constructor() {
    effect(() => {
      this.load(this.fichier(), this.fichierId());
    });
    inject(DestroyRef).onDestroy(() => this.reset());
  }

  private fetchBlob(id: number): Observable<Blob> {
    return this.blobSource()?.(id) ?? this.fichierService.fetchBlob(id);
  }

  private reset(): void {
    this.requestToken++;
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.current.set(null);
    this.kind.set(null);
    this.imageUrl.set(null);
    this.pdfUrl.set(null);
    this.loading.set(false);
    this.failed.set(false);
    this.lightboxOpen.set(false);
  }

  private load(known: Fichier | null, id: number | null): void {
    this.reset();
    if (known === null && id === null) {
      return;
    }
    const token = this.requestToken;
    this.loading.set(true);

    const onFichier = (fichier: Fichier) => {
      if (token !== this.requestToken) return;
      this.current.set(fichier);
      const kind = filePreviewKind(fichier.mimeType);
      this.kind.set(kind);
      if (kind === null) {
        this.loading.set(false);
        return;
      }
      this.fetchBlob(fichier.id).subscribe({
        next: (blob) => {
          if (token !== this.requestToken) return;
          this.objectUrl = URL.createObjectURL(previewBlob(blob, kind));
          if (kind === 'pdf') {
            this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl));
          } else {
            this.imageUrl.set(this.objectUrl);
          }
          this.loading.set(false);
        },
        error: () => this.fail(token),
      });
    };

    if (known) {
      onFichier(known);
    } else {
      this.fichierService.get(id!).subscribe({ next: onFichier, error: () => this.fail(token) });
    }
  }

  private fail(token: number): void {
    if (token !== this.requestToken) return;
    this.loading.set(false);
    this.failed.set(true);
  }

  protected download(): void {
    const fichier = this.current();
    if (fichier) {
      this.fetchBlob(fichier.id).subscribe((blob) => downloadBlob(blob, fichier.nomOriginal));
    }
  }
}
