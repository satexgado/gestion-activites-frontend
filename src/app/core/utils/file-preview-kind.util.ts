/** Shared by every file-preview drawer (dossier documents, admin library, portal documents) to
 *  decide whether inline media (<img>/<iframe>) can be rendered at all. */
export function filePreviewKind(mimeType: string | null | undefined): 'image' | 'pdf' | null {
  if (!mimeType) return null;
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf') return 'pdf';
  return null;
}

/**
 * The preview kind comes from API metadata, but what is rendered is the downloaded blob. Re-wraps it with the
 * type the preview expects, so a blob typed text/html (or anything else) can never be navigated to as a page
 * from the <iframe>/<img> that displays it.
 */
export function previewBlob(blob: Blob, kind: 'image' | 'pdf'): Blob {
  if (kind === 'pdf') {
    return blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
  }
  return blob.type.startsWith('image/') ? blob : new Blob([blob], { type: 'application/octet-stream' });
}
