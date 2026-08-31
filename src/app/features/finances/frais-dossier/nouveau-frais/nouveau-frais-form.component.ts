import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, map } from 'rxjs';
import {
  DsSearchableSelectComponent,
  SearchableSelectOption,
} from '../../../../design-system/ui/ds-searchable-select/ds-searchable-select.component';
import { DossierService } from '../../../dossiers/data/dossier.service';
import { PaiementService } from '../../../dossiers/data/paiement.service';
import { Dossier } from '../../../../core/models/dossier/dossier.model';
import { formatFcfa } from '../../../../core/utils/currency.util';
import { NotificationService } from '../../../../core/services/notification.service';

/**
 * "Nouveau Frais de dossier" — despite the label, this records a PAYMENT (Prix/Payé/Restant are
 * dossier-level computed values, not something created standalone). Submits to the existing,
 * unmodified POST /dossiers/{dossier}/paiements via PaiementService — no backend change needed
 * for this form at all.
 */
@Component({
  selector: 'app-nouveau-frais-form',
  imports: [ReactiveFormsModule, DsSearchableSelectComponent],
  templateUrl: './nouveau-frais-form.component.html',
  styleUrl: './nouveau-frais-form.component.scss',
})
export class NouveauFraisFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dossierService = inject(DossierService);
  private readonly paiementService = inject(PaiementService);
  private readonly notifications = inject(NotificationService);

  /** ModalShellComponent projects this component via <ng-content> rather than an @if of its own —
   * this instance is NOT destroyed/recreated between opens, it's the same component the whole
   * time, just hidden/shown by the shell. So `open` transitioning to true is the actual "starting
   * fresh" signal this component needs — reacted to below to fully reset the form (dossierId AND
   * montant/date/note, which would otherwise silently carry over from a previous use). */
  readonly open = input(false);
  /** Pre-selects a dossier when opened from a row shortcut (Frais de dossier's recouvrement menu)
   * instead of the plain combobox search. */
  readonly initialDossierId = input<number | null>(null);
  /** Supplied by the caller (it already has reference/client from the row it was clicked from) —
   * NOT derived from selectedDossier() below, because DossierService.get() (used to populate the
   * Prix/Payé/Restant preview) doesn't eager-load `client`, so that label would render blank. */
  readonly initialOption = input<SearchableSelectOption | null>(null);

  readonly recorded = output<void>();
  readonly cancelled = output<void>();

  protected readonly formatFcfa = formatFcfa;
  protected readonly selectedDossier = signal<Dossier | null>(null);
  protected readonly loadingDossier = signal(false);
  protected readonly submitting = signal(false);

  protected readonly form = this.fb.group({
    dossierId: this.fb.control<number | null>(null, Validators.required),
    montant: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    // .nonNullable.control() explicitly here — nesting a plain this.fb.control() inside
    // this.fb.nonNullable.group() does NOT retroactively make that control non-nullable,
    // only controls built directly from a raw value by the group() call itself are.
    datePaiement: this.fb.nonNullable.control(new Date().toISOString().slice(0, 10), Validators.required),
    note: this.fb.nonNullable.control(''),
  });

  constructor() {
    this.form.controls.dossierId.valueChanges.subscribe(() => this.onDossierSelected());
    effect(() => {
      if (this.open()) {
        this.form.reset({
          dossierId: this.initialDossierId(),
          montant: null,
          datePaiement: new Date().toISOString().slice(0, 10),
          note: '',
        });
      }
    });
  }

  protected readonly dossierSearch = (query: string): Observable<SearchableSelectOption[]> =>
    this.dossierService
      .list({ search: query, per_page: 20 })
      .pipe(
        map((response) =>
          response.data.map((d) => ({ id: d.id, label: `${d.reference} — ${d.client?.displayName ?? ''}` }))
        )
      );

  protected onDossierSelected(): void {
    const id = this.form.controls.dossierId.value;
    this.selectedDossier.set(null);
    if (!id) return;

    this.loadingDossier.set(true);
    this.dossierService.get(id).subscribe({
      next: (dossier) => {
        this.selectedDossier.set(dossier);
        this.loadingDossier.set(false);
      },
      error: () => this.loadingDossier.set(false),
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { dossierId, montant, datePaiement, note } = this.form.getRawValue();
    if (!dossierId || montant === null) return;

    this.submitting.set(true);
    this.paiementService.create(dossierId, { montant, datePaiement, note: note || null }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.notifications.success('Paiement enregistré.');
        this.recorded.emit();
      },
      error: () => this.submitting.set(false),
    });
  }

  protected cancel(): void {
    this.cancelled.emit();
  }
}
