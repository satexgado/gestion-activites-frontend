/** Best-effort wa.me link — client phone numbers are free text (no enforced format/country code),
 * so this can produce a broken link if a number was saved without one. Same digit-stripping
 * technique as the agency-number link already used in dossier-view.component.ts. */
export function buildWhatsAppHref(phone: string | null | undefined, text: string): string | null {
  const digits = phone?.replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
