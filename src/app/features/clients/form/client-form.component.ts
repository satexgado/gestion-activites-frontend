import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ClientService } from '../data/client.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Client, ClientType } from '../../../core/models/client/client.model';
import { DsCardComponent } from '../../../design-system/ui/ds-card/ds-card.component';

@Component({
  selector: 'app-client-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent],
  templateUrl: './client-form.component.html',
  styleUrl: './client-form.component.scss',
})
export class ClientFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly clientTypes = Object.values(ClientType);
  protected readonly ClientType = ClientType;
  protected readonly isProfessionnel = signal(false);

  protected readonly form = this.fb.group({
    type: this.fb.control<ClientType | ''>('', Validators.required),
    nom: ['', [Validators.required, Validators.maxLength(255)]],
    prenom: [''],
    nomLegal: [''],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(191)]],
    telephone: [''],
    adresse: [''],
    identifiantLegal: [''],
  });

  ngOnInit(): void {
    this.form.controls.type.valueChanges.subscribe((type) => {
      this.isProfessionnel.set(type === ClientType.Professionnel);
    });

    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');

      if (!idParam) {
        this.editingId.set(null);
        this.form.reset({ type: '', nom: '', prenom: '', nomLegal: '', email: '', telephone: '', adresse: '', identifiantLegal: '' });
        return;
      }

      const id = Number(idParam);
      this.editingId.set(id);
      this.clientService.get(id).subscribe((client) => this.patchForm(client));
    });
  }

  protected invalidFieldsCount(): number {
    return Object.values(this.form.controls).filter((control) => control.invalid).length;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: Partial<Client> = {
      type: raw.type as ClientType,
      nom: raw.nom,
      prenom: raw.prenom || undefined,
      nomLegal: raw.nomLegal || undefined,
      email: raw.email,
      telephone: raw.telephone || undefined,
      adresse: raw.adresse || undefined,
      identifiantLegal: raw.identifiantLegal || undefined,
    };

    this.saving.set(true);
    const id = this.editingId();
    const request = id ? this.clientService.updateOne(id, payload) : this.clientService.createOne(payload);

    request.subscribe({
      next: () => {
        this.notifications.success(id ? 'Client modifié.' : 'Client créé.');
        this.router.navigate(['/clients']);
      },
      error: () => this.saving.set(false),
    });
  }

  private patchForm(client: Client): void {
    this.form.patchValue({
      type: client.type,
      nom: client.nom,
      prenom: client.prenom ?? '',
      nomLegal: client.nomLegal ?? '',
      email: client.email,
      telephone: client.telephone ?? '',
      adresse: client.adresse ?? '',
      identifiantLegal: client.identifiantLegal ?? '',
    });
  }
}
