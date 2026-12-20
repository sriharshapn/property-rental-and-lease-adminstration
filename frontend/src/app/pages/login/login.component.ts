import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { parseApiError } from '../../shared/utils/error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="login-page">
      <div class="login-shell card">
        <section class="login-brand-panel" aria-label="PropLease overview">
          <div class="brand">
            <div class="brand-mark">PL</div>
            <div>
              <div class="brand-title">PropLease</div>
              <div class="brand-sub">Admin Console</div>
            </div>
          </div>

          <div class="brand-copy">
            <span class="brand-eyebrow">Property Rental &amp; Lease Administration</span>
            <h1>Manage properties, units, leases, and maintenance in one place.</h1>
            <p>
              Sign in with your administrator credentials to access occupancy analytics,
              active lease tracking, and tenant maintenance workflows.
            </p>
          </div>

          <div class="brand-footer">
            <div class="env-pill">
              <span class="env-dot"></span>
              <span>API: localhost:8080</span>
            </div>
          </div>
        </section>

        <section class="login-form-panel">
          <div class="form-header">
            <h2>Sign in to your account</h2>
            <p class="text-muted">Enter your email address and password to continue.</p>
          </div>

          <div class="auth-notice" *ngIf="!authService.backendAuthEnabled" role="status">
            <strong>Backend authentication not configured:</strong>
            The Spring Boot API currently exposes resource and dashboard endpoints without
            an authentication endpoint. This form is ready for backend integration.
          </div>

          <div class="form-banner-error" *ngIf="errorMessage()" role="alert">
            {{ errorMessage() }}
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="login-form">
            <div class="form-group">
              <label for="email">Email Address <span class="req">*</span></label>
              <input
                id="email"
                type="email"
                formControlName="email"
                class="form-control"
                [class.is-invalid]="isFieldInvalid('email')"
                placeholder="admin@proplease.com"
                autocomplete="email"
              />
              <span class="field-error" *ngIf="isFieldInvalid('email')">
                <ng-container *ngIf="form.controls.email.hasError('required')">
                  Email address is required.
                </ng-container>
                <ng-container *ngIf="form.controls.email.hasError('email')">
                  Please enter a valid email address.
                </ng-container>
              </span>
            </div>

            <div class="form-group">
              <label for="password">Password <span class="req">*</span></label>
              <div class="password-wrap">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  class="form-control password-input"
                  [class.is-invalid]="isFieldInvalid('password')"
                  placeholder="Enter your password"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="password-toggle"
                  (click)="togglePasswordVisibility()"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  [attr.aria-pressed]="showPassword()"
                >
                  <svg *ngIf="!showPassword()" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                  <svg *ngIf="showPassword()" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                </button>
              </div>
              <span class="field-error" *ngIf="isFieldInvalid('password')">
                <ng-container *ngIf="form.controls.password.hasError('required')">
                  Password is required.
                </ng-container>
                <ng-container *ngIf="form.controls.password.hasError('minlength')">
                  Password must be at least 6 characters.
                </ng-container>
              </span>
            </div>

            <div class="login-options">
              <label class="checkbox-row remember-row">
                <input type="checkbox" formControlName="rememberMe" />
                <span>Remember me</span>
              </label>
            </div>

            <div class="login-actions">
              <button type="submit" class="btn-primary login-submit" [disabled]="loading()">
                <span class="spinner btn-spinner" *ngIf="loading()"></span>
                <span>{{ loading() ? 'Signing in...' : 'Sign In' }}</span>
              </button>

              <a *ngIf="!authService.backendAuthEnabled" routerLink="/dashboard" class="btn-ghost login-back-link">
                Return to Dashboard
              </a>
            </div>
          </form>
        </section>
      </div>
    </div>
  `,
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly authService = inject(AuthService);

  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly submitted = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [false]
  });

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  isFieldInvalid(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  onSubmit(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password, rememberMe } = this.form.getRawValue();
    this.loading.set(true);

    this.authService
      .login({ email: email.trim(), password, rememberMe })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.toast.success('Signed in successfully.');
          this.router.navigate(['/dashboard']);
        },
        error: (err: unknown) => {
          if (err instanceof Error && !this.authService.backendAuthEnabled) {
            this.errorMessage.set(err.message);
            return;
          }
          const parsed = parseApiError(err, 'Invalid email or password. Please try again.');
          this.errorMessage.set(
            parsed.status === 401 || parsed.status === 403
              ? 'Invalid email or password. Please check your credentials and try again.'
              : parsed.message
          );
        }
      });
  }
}
