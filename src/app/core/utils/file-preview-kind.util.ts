/** Shared by every file-preview drawer (dossier documents, admin library, portal documents) to
 *  decide whether inline media (<img>/<iframe>) can be rendered at all. */
export function filePreviewKind(mimeType: string | null | undefined): 'image' | 'pdf' | null {
  if (!mimeType) return null;
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf') return 'pdf';
  return null;
}
