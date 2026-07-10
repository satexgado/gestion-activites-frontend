import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminUserService } from '../data/admin-user.service';
import { RoleService } from '../../roles/data/role.service';
import { ClientService } from '../../../clients/data/client.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AdminUserPayload } from '../../../../core/models/admin/admin-user.model';
import { Role } from '../../../../core/models/admin/role.model';
import { Client } from '../../../../core/models/client/client.model';
import { clientDisplayName } from '../../../../core/utils/client-display-name.util';
import { DsCardComponent } from '../../../../design-system/ui/ds-card/ds-card.component';

@Component({
  selector: 'app-admin-user-form',
  imports: [ReactiveFormsModule, RouterLink, DsCardComponent],
  templateUrl: './admin-user-form.component.html',
  styleUrl: './admin-user-form.component.scss',
})
export class AdminUserFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly userService = inject(AdminUserService);
  private readonly roleService = inject(RoleService);
  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly roles = signal<Role[]>([]);
  protected readonly clients = signal<Client[]>([]);
  protected readonly isClientRole = signal(false);
  protected readonly clientDisplayName = clientDisplayName;

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(191)]],
    password: [''],
    role: ['', Validators.required],
    clientId: this.fb.control<number | null>(null),
  });

  ngOnInit(): void {
    this.roleService.list().subscribe((roles) => this.roles.set(roles));
    this.clientService.list({ per_page: 100 }).subscribe((response) => this.clients.set(response.data));

    this.form.controls.role.valueChanges.subscribe((role) => {
      this.isClientRole.set(role === 'client');
    });

    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');

      if (!idParam) {
        this.editingId.set(null);
        // Pre-fill role/clientId when arriving from a "create account for this
        // client" shortcut (client-list/client-detail) — query params only,
        // never used when editing an existing user.
        const query = this.route.snapshot.queryParamMap;
        const presetRole = query.get('role') ?? '';
        const presetClientId = query.get('clientId');
        this.form.reset({
          name: '',
          email: '',
          password: '',
          role: presetRole,
          clientId: presetClientId ? Number(presetClientId) : null,
        });
        this.form.controls.password.addValidators([Validators.required, Validators.minLength(8)]);
        this.form.controls.password.updateValueAndValidity();
        return;
      }

      const id = Number(idParam);
      this.editingId.set(id);
      // Password isn't required (or returned) when editing — leaving it blank keeps the current one.
      this.form.controls.password.clearValidators();
      this.form.controls.password.addValidators(Validators.minLength(8));
      this.form.controls.password.updateValueAndValidity();
      this.userService.get(id).subscribe((user) => {
        this.form.patchValue({
          name: user.name,
          email: user.email,
          role: user.role,
          clientId: user.clientId ?? null,
        });
      });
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
    const payload: AdminUserPayload = {
      name: raw.name,
      email: raw.email,
      role: raw.role,
      clientId: this.isClientRole() ? raw.clientId : null,
    };
    if (raw.password) {
      payload.password = raw.password;
    }

    this.saving.set(true);
    const id = this.editingId();
    const request = id ? this.userService.updateOne(id, payload) : this.userService.createOne(payload);

    request.subscribe({
      next: () => {
        this.notifications.success(id ? 'Utilisateur modifié.' : 'Utilisateur créé.');
        this.router.navigate(['/admin/users']);
      },
      error: () => this.saving.set(false),
    });
  }
}
