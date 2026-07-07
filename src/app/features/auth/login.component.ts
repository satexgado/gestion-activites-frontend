import { Component, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TimeoutError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  standalone: false,
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  loginForm: FormGroup;
  // Signal, not a plain property: this app has no zone.js (zoneless by
  // default), so mutating a plain property inside an async subscribe
  // callback never triggers a re-render — the button would visually stay
  // stuck on "Connexion..." forever even after the request resolved.
  readonly loading = signal(false);
  returnUrl: string;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
  }

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.loading.set(true);
    const { email, password } = this.loginForm.value;
    this.authService.login(email, password).subscribe({
      next: () => {
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const message =
          err instanceof TimeoutError
            ? "Le serveur ne répond pas. Vérifiez votre connexion et réessayez."
            : 'Email ou mot de passe incorrect';
        this.snackBar.open(message, 'Fermer', { duration: 3000 });
      }
    });
  }
}