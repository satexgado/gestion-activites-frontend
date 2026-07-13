import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PaiementService } from '../../data/paiement.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Permission } from '../../../../core/models/auth/permission.enum';
import { Dossier } from '../../../../core/models/dossier/dossier.model';
import { formatFcfa } from '../../../../core/utils/currency.util';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';

@Component({
  selector: 'app-paiements-card',
  imports: [ReactiveFormsModule, DatePipe, DsCardComponent],
  templateUrl: './paiements-card.component.html',
  styleUrl: './paiements-card.component.scss',
})
export class PaiementsCardComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly paiementService = inject(PaiementService);
  protected readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly Permission = Permission;
  protected readonly formatFcfa = formatFcfa;

  readonly dossier = input.required<Dossier>();
  readonly dossierUpdated = output<Dossier>();

  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly deletingId = signal<number | null>(null);

  protected readonly paiements = computed(() => this.dossier().paiements ?? []);

  protected readonly form = this.fb.group({
    montant: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
    datePaiement: this.fb.control(new Date().toISOString().slice(0, 10), Validators.required),
    note: this.fb.control(''),
  });

  protected openForm(): void {
    this.form.reset({ montant: null, datePaiement: new Date().toISOString().slice(0, 10), note: '' });
    this.formOpen.set(true);
  }

  protected cancelForm(): void {
    this.formOpen.set(false);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.paiementService
      .create(this.dossier().id, {
        montant: raw.montant!,
        datePaiement: raw.datePaiement,
        note: raw.note || null,
      })
      .subscribe({
        next: (updated) => {
          this.dossierUpdated.emit(updated);
          this.notifications.success('Paiement enregistré.');
          this.saving.set(false);
          this.formOpen.set(false);
        },
        error: () => this.saving.set(false),
      });
  }

  protected deletePaiement(paiementId: number): void {
    if (!window.confirm('Supprimer ce paiement ?')) {
      return;
    }
    this.deletingId.set(paiementId);
    this.paiementService.remove(this.dossier().id, paiementId).subscribe({
      next: (updated) => {
        this.dossierUpdated.emit(updated);
        this.notifications.success('Paiement supprimé.');
        this.deletingId.set(null);
      },
      error: () => this.deletingId.set(null),
    });
  }
}
