import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-profile-info-form',
  imports: [ReactiveFormsModule],
  templateUrl: './profile-info-form.component.html',
  styleUrl: './profile-info-form.component.scss',
})
export class ProfileInfoFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    currentPassword: [''],
    password: ['', [Validators.minLength(8)]],
    passwordConfirmation: [''],
  });

  ngOnInit(): void {
    const user = this.authService.currentUser;
    if (user) {
      this.form.patchValue({ name: user.name });
    }

    this.form.controls.password.valueChanges.subscribe((password) => {
      const currentPasswordControl = this.form.controls.currentPassword;
      if (password) {
        currentPasswordControl.addValidators(Validators.required);
      } else {
        currentPasswordControl.clearValidators();
      }
      currentPasswordControl.updateValueAndValidity();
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
    if (raw.password && raw.password !== raw.passwordConfirmation) {
      this.notifications.error('Les mots de passe ne correspondent pas.');
      return;
    }

    this.saving.set(true);
    this.authService
      .updateProfile({
        name: raw.name,
        ...(raw.password
          ? {
              currentPassword: raw.currentPassword,
              password: raw.password,
              password_confirmation: raw.passwordConfirmation,
            }
          : {}),
      })
      .subscribe({
        next: () => {
          this.notifications.success('Profil mis à jour.');
          this.saving.set(false);
          this.form.patchValue({ currentPassword: '', password: '', passwordConfirmation: '' });
          this.form.markAsPristine();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.notifications.error(err?.error?.message ?? err?.error?.errors?.currentPassword?.[0] ?? 'Mise à jour impossible.');
        },
      });
  }
}
