import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Tenant } from '../../core/models/domain.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { parseApiError } from '../../shared/utils/error.util';

@Component({
  selector: 'app-tenants',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ModalComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Tenants</h1>
        <p class="subtitle">Maintain tenant directory, contact details, and residential addresses.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-ghost" (click)="loadTenants()">Refresh</button>
        <button type="button" class="btn-primary" (click)="openCreateModal()">+ Add Tenant</button>
      </div>
    </div>

    <div class="summary-strip" *ngIf="!loading && !error">
      <div class="summary-chip">
        <span class="chip-label">Registered Tenants</span>
        <span class="chip-value">{{ tenants.length }}</span>
      </div>
    </div>

    <section class="card panel">
      <div class="toolbar">
        <div class="toolbar-group">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" class="search-icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="11" cy="11" r="7"/>
              <path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              type="text"
              class="form-control"
              placeholder="Search code, name, email, or phone..."
              [(ngModel)]="searchTerm"
            />
          </div>
        </div>
        <span class="results-count tabular-nums">{{ filteredTenants.length }} shown</span>
      </div>

      <div *ngIf="loading" class="state-box">
        <span class="spinner"></span>
        <span>Loading tenants...</span>
      </div>

      <div *ngIf="!loading && error" class="state-box error" style="margin: 1.25rem;">
        <strong>Unable to load tenants</strong>
        <p>{{ error }}</p>
        <button type="button" class="btn-ghost btn-sm" (click)="loadTenants()">Retry</button>
      </div>

      <div *ngIf="!loading && !error && filteredTenants.length > 0" class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Full Name</th>
              <th>Contact</th>
              <th>Current Address</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let tenant of filteredTenants">
              <td class="mono font-medium">{{ tenant.tenantCode }}</td>
              <td>
                <div class="tenant-name-cell">
                  <span class="initials">{{ getInitials(tenant.fullName) }}</span>
                  <span class="font-medium">{{ tenant.fullName }}</span>
                </div>
              </td>
              <td>
                <div class="cell-stack">
                  <span>{{ tenant.email }}</span>
                  <span class="cell-secondary tabular-nums">{{ tenant.phone }}</span>
                </div>
              </td>
              <td class="addr-cell">{{ tenant.currentAddress }}</td>
              <td>
                <div class="actions-cell">
                  <button type="button" class="btn-ghost btn-sm" (click)="openEditModal(tenant)">Edit</button>
                  <button type="button" class="btn-icon-danger" (click)="promptDelete(tenant)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && !error && filteredTenants.length === 0" class="empty-msg">
        <p>{{ tenants.length === 0 ? 'No tenants registered yet.' : 'No tenants match your search.' }}</p>
        <button *ngIf="tenants.length === 0" type="button" class="btn-primary btn-sm" (click)="openCreateModal()">
          Add First Tenant
        </button>
      </div>
    </section>

    <!-- Create / Edit Modal -->
    <app-modal
      [open]="modalOpen"
      [title]="editingId ? 'Edit Tenant' : 'Add Tenant'"
      [subtitle]="editingId ? 'Update tenant contact details or address.' : 'Register a new tenant profile.'"
      (closed)="closeModal()"
    >
      <div *ngIf="formError" class="form-banner-error">{{ formError }}</div>

      <form [formGroup]="form" (ngSubmit)="saveTenant()" id="tenantForm">
        <div class="form-grid">
          <div class="form-group">
            <label for="tenantCode">Tenant Code <span class="req">*</span></label>
            <input
              id="tenantCode"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('tenantCode')"
              formControlName="tenantCode"
              placeholder="e.g. TEN-006"
            />
            <span *ngIf="getFieldError('tenantCode')" class="field-error">{{ getFieldError('tenantCode') }}</span>
          </div>

          <div class="form-group">
            <label for="fullName">Full Name <span class="req">*</span></label>
            <input
              id="fullName"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('fullName')"
              formControlName="fullName"
              placeholder="e.g. Aditi Deshmukh"
            />
            <span *ngIf="getFieldError('fullName')" class="field-error">{{ getFieldError('fullName') }}</span>
          </div>

          <div class="form-group">
            <label for="phone">Phone Number <span class="req">*</span></label>
            <input
              id="phone"
              type="tel"
              class="form-control"
              [class.is-invalid]="isInvalid('phone')"
              formControlName="phone"
              placeholder="e.g. +91-9845066677"
            />
            <span *ngIf="getFieldError('phone')" class="field-error">{{ getFieldError('phone') }}</span>
          </div>

          <div class="form-group">
            <label for="email">Email Address <span class="req">*</span></label>
            <input
              id="email"
              type="email"
              class="form-control"
              [class.is-invalid]="isInvalid('email')"
              formControlName="email"
              placeholder="e.g. aditi@example.com"
            />
            <span *ngIf="getFieldError('email')" class="field-error">{{ getFieldError('email') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="currentAddress">Current Address <span class="req">*</span></label>
            <textarea
              id="currentAddress"
              class="form-control"
              [class.is-invalid]="isInvalid('currentAddress')"
              formControlName="currentAddress"
              placeholder="Full residential address"
            ></textarea>
            <span *ngIf="getFieldError('currentAddress')" class="field-error">{{ getFieldError('currentAddress') }}</span>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn-ghost" [disabled]="saving" (click)="closeModal()">Cancel</button>
        <button type="submit" form="tenantForm" class="btn-primary" [disabled]="saving">
          {{ saving ? 'Saving...' : (editingId ? 'Save Changes' : 'Create Tenant') }}
        </button>
      </div>
    </app-modal>

    <app-confirm-dialog
      [open]="deleteTarget !== null"
      title="Delete Tenant"
      [message]="deleteMessage"
      [busy]="deleting"
      [errorMessage]="deleteError"
      (cancelled)="cancelDelete()"
      (confirmed)="confirmDelete()"
    ></app-confirm-dialog>
  `,
  styles: [`
    .tenant-name-cell {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }

    .initials {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background: #e6f4f1;
      color: var(--brand-primary);
      font-size: 0.72rem;
      font-weight: 700;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .addr-cell {
      max-width: 300px;
      color: var(--text-secondary);
      font-size: 0.84rem;
    }
  `]
})
export class TenantsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  tenants: Tenant[] = [];
  loading = true;
  error = '';
  searchTerm = '';

  modalOpen = false;
  editingId: number | null = null;
  saving = false;
  formError = '';
  serverFieldErrors: Record<string, string> = {};

  deleteTarget: Tenant | null = null;
  deleting = false;
  deleteError = '';

  readonly form = this.fb.nonNullable.group({
    tenantCode: ['', [Validators.required, Validators.maxLength(30)]],
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,20}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    currentAddress: ['', [Validators.required, Validators.maxLength(255)]]
  });

  get filteredTenants(): Tenant[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.tenants;
    return this.tenants.filter(
      (t) =>
        t.tenantCode.toLowerCase().includes(q) ||
        t.fullName.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        t.currentAddress.toLowerCase().includes(q)
    );
  }

  get deleteMessage(): string {
    if (!this.deleteTarget) return '';
    return `Delete tenant "${this.deleteTarget.fullName}" (${this.deleteTarget.tenantCode})? Tenants with existing lease history cannot be deleted.`;
  }

  ngOnInit(): void {
    this.loadTenants();
  }

  loadTenants(): void {
    this.loading = true;
    this.error = '';
    this.api.getTenants().subscribe({
      next: (data) => {
        this.tenants = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = parseApiError(err, 'Failed to fetch tenants.').message;
        this.loading = false;
      }
    });
  }

  getInitials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  openCreateModal(): void {
    this.editingId = null;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      tenantCode: '',
      fullName: '',
      phone: '',
      email: '',
      currentAddress: ''
    });
    this.modalOpen = true;
  }

  openEditModal(tenant: Tenant): void {
    this.editingId = tenant.tenantId ?? null;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      tenantCode: tenant.tenantCode,
      fullName: tenant.fullName,
      phone: tenant.phone,
      email: tenant.email,
      currentAddress: tenant.currentAddress
    });
    this.modalOpen = true;
  }

  closeModal(): void {
    if (!this.saving) {
      this.modalOpen = false;
    }
  }

  saveTenant(): void {
    this.formError = '';
    this.serverFieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: Tenant = this.form.getRawValue();
    this.saving = true;

    const request$ = this.editingId
      ? this.api.updateTenant(this.editingId, payload)
      : this.api.createTenant(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.modalOpen = false;
        this.toast.success(this.editingId ? 'Tenant updated successfully.' : 'Tenant added successfully.');
        this.loadTenants();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Could not save tenant.');
        this.formError = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      }
    });
  }

  promptDelete(tenant: Tenant): void {
    this.deleteTarget = tenant;
    this.deleteError = '';
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.deleteTarget = null;
      this.deleteError = '';
    }
  }

  confirmDelete(): void {
    if (!this.deleteTarget?.tenantId) return;
    this.deleting = true;
    this.deleteError = '';

    this.api.deleteTenant(this.deleteTarget.tenantId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toast.success('Tenant deleted.');
        this.loadTenants();
      },
      error: (err) => {
        this.deleteError = parseApiError(err, 'Cannot delete this tenant.').message;
        this.deleting = false;
      }
    });
  }

  isInvalid(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return (control.invalid && control.touched) || Boolean(this.serverFieldErrors[field]);
  }

  getFieldError(field: keyof typeof this.form.controls): string {
    if (this.serverFieldErrors[field]) {
      return this.serverFieldErrors[field];
    }
    const control = this.form.controls[field];
    if (!control.touched || !control.errors) return '';
    if (control.errors['required']) return 'This field is required.';
    if (control.errors['email']) return 'Enter a valid email address.';
    if (control.errors['pattern']) return 'Phone must be 7–20 valid characters (+, -, digits, spaces).';
    if (control.errors['maxlength']) {
      return `Maximum ${control.errors['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Invalid value.';
  }
}
