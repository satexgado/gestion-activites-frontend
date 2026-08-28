/** Repli tant que le vrai DocumentType n'est pas encore chargé — mêmes valeurs que l'ancien code en dur, pour ne pas régresser le comportement pendant le chargement. */
export const DEFAULT_UPLOAD_ACCEPT = '.pdf,.jpg,.jpeg,.png';
export const DEFAULT_UPLOAD_MAX_SIZE_MO = 25;

/** DocumentType.extensionsAutorisees est stocké sans point, en minuscules (ex. 'pdf') — l'attribut natif <input accept> attend '.pdf,.jpg,...'. */
export function buildAcceptAttribute(extensions: string[] | undefined | null): string {
  return extensions?.length ? extensions.map((ext) => `.${ext}`).join(',') : DEFAULT_UPLOAD_ACCEPT;
}
