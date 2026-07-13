import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, Validators, NonNullableFormBuilder } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { TarifSpecifiqueService } from '../data/tarif-specifique.service';
import { ProcessTemplateService } from '../../process-templates/data/process-template.service';
import { ClientService } from '../../clients/data/client.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { Client } from '../../../core/models/client/client.model';
import { clientDisplayName } from '../../../core/utils/client-display-name.util';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

/** Create-only — tarifs_specifiques is an append-only history, see TarifSpecifiqueController. */
@Component({
  selector: 'app-tarif-specifique-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent],
  templateUrl: './tarif-specifique-form.component.html',
  styleUrl: './tarif-form.component.scss',
})
export class TarifSpecifiqueFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly tarifSpecifiqueService = inject(TarifSpecifiqueService);
  private readonly processTemplateService = inject(ProcessTemplateService);
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly clients = signal<Client[]>([]);
  protected readonly processTemplates = signal<ProcessTemplate[]>([]);
  protected readonly clientDisplayName = clientDisplayName;

  protected readonly form = this.fb.group({
    clientId: this.fb.control<number | null>(null, Validators.required),
    processTemplateId: this.fb.control<number | null>(null, Validators.required),
    montant: [0, [Validators.required, Validators.min(0)]],
    dateEffet: [new Date().toISOString().slice(0, 10), Validators.required],
  });

  ngOnInit(): void {
    this.clientService.list({ per_page: 200 }).subscribe((response) => this.clients.set(response.data));
    this.processTemplateService.list({ per_page: 100 }).subscribe((response) => this.processTemplates.set(response.data));
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.tarifSpecifiqueService
      .createOne({
        clientId: raw.clientId!,
        processTemplateId: raw.processTemplateId!,
        montant: raw.montant,
        dateEffet: raw.dateEffet,
      })
      .subscribe({
        next: () => {
          this.notifications.success('Tarif spécifique créé.');
          this.router.navigate(['/admin/tarifs']);
        },
        error: () => this.saving.set(false),
      });
  }
}
