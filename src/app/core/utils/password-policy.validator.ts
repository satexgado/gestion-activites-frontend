import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const PASSWORD_POLICY_HINT = '8 caractères minimum, avec au moins une lettre et un chiffre.';

/**
 * Mirrors the backend PasswordPolicy (letters + numbers). Empty values pass: pair it with Validators.required
 * where the field is mandatory, and with Validators.minLength(8) for the length rule.
 */
export const passwordPolicyValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as string | null;
  if (!value) return null;
  return /\p{L}/u.test(value) && /\p{N}/u.test(value) ? null : { passwordPolicy: true };
};
