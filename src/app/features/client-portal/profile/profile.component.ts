import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { passwordPolicyValidator } from '../../../core/utils/password-policy.validator';
import { PortalProfileService } from '../data/portal-profile.service';
import { Client, ClientType } from '../../../core/models/client/client.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { clientDisplayName } from '../../../core/utils/client-display-name.util';
import { vibrateTap } from '../../../core/utils/haptics.util';
import { DsAvatarComponent } from '../../../design-system/ui/ds-avatar/ds-avatar.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { Permission } from '../../../core/models/auth/permission.enum';
import { ProfileNotificationsListComponent } from '../../profile/notifications-list/profile-notifications-list.component';

const samePasswords = (group: AbstractControl): ValidationErrors | null => {
  const { password, passwordConfirmation } = group.getRawValue();
  return password && password !== passwordConfirmation ? { mismatch: true } : null;
};

/**
 * "Mon profil" — the only page of the client space that changes anything: phone and address,
 * password, and the e-mail notifications switch. Identity (name, e-mail, legal data) is managed
 * by the agency and shown locked.
 */
@Component({
  selector: 'app-portal-profile',
  imports: [DsAvatarComponent, EmptyStateComponent, ReactiveFormsModule, ProfileNotificationsListComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly portalProfileService = inject(PortalProfileService);
  private readonly notifications = inject(NotificationService);
  protected readonly authService = inject(AuthService);
  private readonly sessionUser = toSignal(this.authService.currentUser$, { initialValue: null });
  protected readonly mustChangePassword = computed(() => this.sessionUser()?.mustChangePassword === true);

  protected readonly canWrite = computed(() => this.authService.hasPermission(Permission.PortalProfileWrite));
  protected readonly ClientType = ClientType;
  protected readonly displayName = clientDisplayName;

  /** "août 2026" — the app-wide DatePipe locale isn't French, so formatted explicitly. */
  protected clientSince(client: Client): string {
    return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(client.createdAt));
  }

  protected readonly client = signal<Client | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly savingPassword = signal(false);

  /** Only telephone/adresse are client-editable — legal identity fields stay staff-managed (see PortalProfileController::update). */
  protected readonly form = this.fb.group({
    telephone: this.fb.control(''),
    adresse: this.fb.control(''),
  });

  protected readonly passwordForm = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8), passwordPolicyValidator]],
      passwordConfirmation: ['', Validators.required],
    },
    { validators: samePasswords }
  );

  ngOnInit(): void {
    this.portalProfileService.getProfile().subscribe({
      next: (client) => {
        this.client.set(client);
        this.form.patchValue({ telephone: client.telephone ?? '', adresse: client.adresse ?? '' });
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected save(): void {
    this.saving.set(true);
    this.portalProfileService.update(this.form.getRawValue()).subscribe({
      next: (client) => {
        this.client.set(client);
        this.form.markAsPristine();
        this.saving.set(false);
        this.notifications.success('Profil mis à jour.');
      },
      error: () => this.saving.set(false),
    });
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const raw = this.passwordForm.getRawValue();
    this.savingPassword.set(true);
    this.authService
      .updateProfile({ currentPassword: raw.currentPassword, password: raw.password, password_confirmation: raw.passwordConfirmation })
      .subscribe({
        next: () => {
          this.savingPassword.set(false);
          this.passwordForm.reset();
          this.notifications.success('Mot de passe modifié.');
        },
        // The global error interceptor already toasts the server's message (e.g. wrong current password).
        error: () => this.savingPassword.set(false),
      });
  }

  protected toggleEmailNotifications(): void {
    const current = this.client();
    if (!current) return;
    vibrateTap();
    const next = !current.emailNotificationsEnabled;
    this.client.set({ ...current, emailNotificationsEnabled: next });
    this.portalProfileService.update({ emailNotificationsEnabled: next }).subscribe({
      next: (client) => this.client.set(client),
      error: () => this.client.set(current),
    });
  }
}
