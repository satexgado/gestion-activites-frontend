import { DatePipe } from '@angular/common';

/** "9 Aug" si `iso` tombe dans l'année en cours, "9 Aug 2025" sinon — évite l'ambiguïté d'une
 * date sans année sur les timelines d'avancement dès qu'une étape date d'une année différente. */
export function formatStepDate(iso: string, datePipe: DatePipe): string | null {
  const sameYear = new Date(iso).getFullYear() === new Date().getFullYear();
  return datePipe.transform(iso, sameYear ? 'd MMM' : 'd MMM y');
}
