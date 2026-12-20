import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Lease, LeaseStatus, RentalUnit, Tenant } from '../../core/models/domain.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { badgeClass, parseApiError } from '../../shared/utils/error.util';

function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value;
  const end = group.get('endDate')?.value;
  if (!start || !end) return null;
  return end > start ? null : { invalidDateRange: true };
}

@Component({
  selector: 'app-leases',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ModalComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Leases</h1>
        <p class="subtitle">Create and administer lease agreements with automatic occupancy sync and overlap protection.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-ghost" (click)="loadData()">Refresh</button>
        <button
          type="button"
          class="btn-primary"
          [disabled]="units.length === 0 || tenants.length === 0"
          (click)="openCreateModal()"
        >
          + Create Lease
        </button>
      </div>
    </div>

    <div class="summary-strip" *ngIf="!loading && !error">
      <div class="summary-chip">
        <span class="chip-label">Total Leases</span>
        <span class="chip-value">{{ leases.length }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Active</span>
        <span class="chip-value">{{ countByStatus('Active') }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Monthly Rent Roll</span>
        <span class="chip-value">{{ activeRentRoll | currency:'INR':'symbol':'1.0-0' }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Deposits Held</span>
        <span class="chip-value">{{ activeDeposits | currency:'INR':'symbol':'1.0-0' }}</span>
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
              placeholder="Search lease #, tenant, unit, or property..."
              [(ngModel)]="searchTerm"
            />
          </div>
          <select class="form-control filter-select" [(ngModel)]="statusFilter">
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
        <span class="results-count tabular-nums">{{ filteredLeases.length }} shown</span>
      </div>

      <div *ngIf="loading" class="state-box">
        <span class="spinner"></span>
        <span>Loading lease agreements...</span>
      </div>

      <div *ngIf="!loading && error" class="state-box error" style="margin: 1.25rem;">
        <strong>Unable to load leases</strong>
        <p>{{ error }}</p>
        <button type="button" class="btn-ghost btn-sm" (click)="loadData()">Retry</button>
      </div>

      <div *ngIf="!loading && !error && filteredLeases.length > 0" class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Lease #</th>
              <th>Unit</th>
              <th>Tenant</th>
              <th>Term</th>
              <th>Rent / Deposit</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let lease of filteredLeases">
              <td class="mono font-medium">{{ lease.leaseNumber }}</td>
              <td>
                <div class="cell-stack">
                  <span class="cell-primary">{{ lease.unitNumber || 'Unit #' + lease.unitId }}</span>
                  <span *ngIf="lease.propertyName" class="cell-secondary">{{ lease.propertyName }}</span>
                </div>
              </td>
              <td>
                <div class="cell-stack">
                  <span class="cell-primary">{{ lease.tenantName || 'Tenant #' + lease.tenantId }}</span>
                  <span *ngIf="lease.tenantCode" class="cell-secondary mono">{{ lease.tenantCode }}</span>
                </div>
              </td>
              <td class="tabular-nums">
                <div class="cell-stack">
                  <span>{{ lease.startDate | date:'mediumDate' }}</span>
                  <span class="cell-secondary">to {{ lease.endDate | date:'mediumDate' }}</span>
                </div>
              </td>
              <td class="tabular-nums">
                <div class="cell-stack">
                  <span class="font-medium">{{ lease.monthlyRent | currency:'INR':'symbol':'1.0-0' }}/mo</span>
                  <span class="cell-secondary">Dep: {{ lease.depositAmount | currency:'INR':'symbol':'1.0-0' }}</span>
                </div>
              </td>
              <td>
                <span class="badge" [ngClass]="toBadge(lease.leaseStatus)">{{ lease.leaseStatus }}</span>
              </td>
              <td>
                <div class="actions-cell">
                  <button type="button" class="btn-ghost btn-sm" (click)="openEditModal(lease)">Edit</button>
                  <button type="button" class="btn-icon-danger" (click)="promptDelete(lease)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && !error && filteredLeases.length === 0" class="empty-msg">
        <p *ngIf="units.length === 0 || tenants.length === 0">Add at least one rental unit and one tenant before creating a lease.</p>
        <p *ngIf="units.length > 0 && tenants.length > 0 && leases.length === 0">No leases created yet.</p>
        <p *ngIf="leases.length > 0">No leases match your current filters.</p>
      </div>
    </section>

    <!-- Create / Edit Modal -->
    <app-modal
      [open]="modalOpen"
      [title]="editingId ? 'Edit Lease Agreement' : 'Create Lease Agreement'"
      [subtitle]="editingId ? 'Modify lease terms or transition an active lease status.' : 'Backend automatically prevents overlapping active leases and syncs unit occupancy.'"
      size="lg"
      (closed)="closeModal()"
    >
      <div *ngIf="formError" class="form-banner-error">{{ formError }}</div>

      <form [formGroup]="form" (ngSubmit)="saveLease()" id="leaseForm">
        <div class="form-grid">
          <div class="form-group">
            <label for="leaseNumber">Lease Number <span class="req">*</span></label>
            <input
              id="leaseNumber"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('leaseNumber')"
              formControlName="leaseNumber"
              placeholder="e.g. LEASE-2026-005"
            />
            <span *ngIf="getFieldError('leaseNumber')" class="field-error">{{ getFieldError('leaseNumber') }}</span>
          </div>

          <div class="form-group">
            <label for="leaseStatus">Lease Status <span class="req">*</span></label>
            <select
              id="leaseStatus"
              class="form-control"
              [class.is-invalid]="isInvalid('leaseStatus')"
              formControlName="leaseStatus"
            >
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <span *ngIf="isClosedLeaseEditing" class="form-hint">Closed leases cannot change status.</span>
            <span *ngIf="getFieldError('leaseStatus')" class="field-error">{{ getFieldError('leaseStatus') }}</span>
          </div>

          <div class="form-group">
            <label for="leaseUnit">Rental Unit <span class="req">*</span></label>
            <select
              id="leaseUnit"
              class="form-control"
              [class.is-invalid]="isInvalid('unitId')"
              formControlName="unitId"
              (change)="onUnitSelected()"
            >
              <option [ngValue]="0" disabled>Select a unit</option>
              <option *ngFor="let u of units" [ngValue]="u.unitId">
                {{ u.unitNumber }} — {{ u.propertyName || 'Property #' + u.propertyId }} ({{ u.unitStatus }})
              </option>
            </select>
            <span *ngIf="getFieldError('unitId')" class="field-error">{{ getFieldError('unitId') }}</span>
          </div>

          <div class="form-group">
            <label for="leaseTenant">Tenant <span class="req">*</span></label>
            <select
              id="leaseTenant"
              class="form-control"
              [class.is-invalid]="isInvalid('tenantId')"
              formControlName="tenantId"
            >
              <option [ngValue]="0" disabled>Select a tenant</option>
              <option *ngFor="let t of tenants" [ngValue]="t.tenantId">
                {{ t.fullName }} ({{ t.tenantCode }})
              </option>
            </select>
            <span *ngIf="getFieldError('tenantId')" class="field-error">{{ getFieldError('tenantId') }}</span>
          </div>

          <div class="form-group">
            <label for="startDate">Start Date <span class="req">*</span></label>
            <input
              id="startDate"
              type="date"
              class="form-control"
              [class.is-invalid]="isInvalid('startDate')"
              formControlName="startDate"
            />
            <span *ngIf="getFieldError('startDate')" class="field-error">{{ getFieldError('startDate') }}</span>
          </div>

          <div class="form-group">
            <label for="endDate">End Date <span class="req">*</span></label>
            <input
              id="endDate"
              type="date"
              class="form-control"
              [class.is-invalid]="isInvalid('endDate') || hasDateRangeError"
              formControlName="endDate"
            />
            <span *ngIf="hasDateRangeError" class="field-error">End date must be strictly after start date.</span>
            <span *ngIf="!hasDateRangeError && getFieldError('endDate')" class="field-error">{{ getFieldError('endDate') }}</span>
          </div>

          <div class="form-group">
            <label for="leaseRent">Monthly Rent (INR) <span class="req">*</span></label>
            <input
              id="leaseRent"
              type="number"
              step="0.01"
              class="form-control"
              [class.is-invalid]="isInvalid('monthlyRent')"
              formControlName="monthlyRent"
            />
            <span *ngIf="getFieldError('monthlyRent')" class="field-error">{{ getFieldError('monthlyRent') }}</span>
          </div>

          <div class="form-group">
            <label for="depositAmount">Deposit Amount (INR) <span class="req">*</span></label>
            <input
              id="depositAmount"
              type="number"
              step="0.01"
              class="form-control"
              [class.is-invalid]="isInvalid('depositAmount')"
              formControlName="depositAmount"
            />
            <span *ngIf="getFieldError('depositAmount')" class="field-error">{{ getFieldError('depositAmount') }}</span>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn-ghost" [disabled]="saving" (click)="closeModal()">Cancel</button>
        <button type="submit" form="leaseForm" class="btn-primary" [disabled]="saving">
          {{ saving ? 'Saving...' : (editingId ? 'Save Changes' : 'Create Lease') }}
        </button>
      </div>
    </app-modal>

    <app-confirm-dialog
      [open]="deleteTarget !== null"
      title="Delete Lease Agreement"
      [message]="deleteMessage"
      [busy]="deleting"
      [errorMessage]="deleteError"
      (cancelled)="cancelDelete()"
      (confirmed)="confirmDelete()"
    ></app-confirm-dialog>
  `
})
export class LeasesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly toBadge = badgeClass;

  leases: Lease[] = [];
  units: RentalUnit[] = [];
  tenants: Tenant[] = [];
  loading = true;
  error = '';

  searchTerm = '';
  statusFilter = 'ALL';

  modalOpen = false;
  editingId: number | null = null;
  editingOriginalStatus: LeaseStatus | null = null;
  saving = false;
  formError = '';
  serverFieldErrors: Record<string, string> = {};

  deleteTarget: Lease | null = null;
  deleting = false;
  deleteError = '';

  readonly form = this.fb.nonNullable.group(
    {
      leaseNumber: ['', [Validators.required, Validators.maxLength(40)]],
      unitId: [0, [Validators.required, Validators.min(1)]],
      tenantId: [0, [Validators.required, Validators.min(1)]],
      startDate: ['', [Validators.required]],
      endDate: ['', [Validators.required]],
      monthlyRent: [0, [Validators.required, Validators.min(0.01)]],
      depositAmount: [0, [Validators.required, Validators.min(0.01)]],
      leaseStatus: ['Active' as LeaseStatus, [Validators.required]]
    },
    { validators: dateRangeValidator }
  );

  get activeRentRoll(): number {
    return this.leases
      .filter((l) => l.leaseStatus === 'Active')
      .reduce((sum, l) => sum + Number(l.monthlyRent || 0), 0);
  }

  get activeDeposits(): number {
    return this.leases
      .filter((l) => l.leaseStatus === 'Active')
      .reduce((sum, l) => sum + Number(l.depositAmount || 0), 0);
  }

  get isClosedLeaseEditing(): boolean {
    return this.editingId !== null && this.editingOriginalStatus !== null && this.editingOriginalStatus !== 'Active';
  }

  get hasDateRangeError(): boolean {
    return Boolean(this.form.errors?.['invalidDateRange']) && this.form.controls.endDate.touched;
  }

  get filteredLeases(): Lease[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.leases.filter((l) => {
      if (this.statusFilter !== 'ALL' && l.leaseStatus !== this.statusFilter) return false;
      if (!q) return true;
      return (
        l.leaseNumber.toLowerCase().includes(q) ||
        (l.tenantName || '').toLowerCase().includes(q) ||
        (l.tenantCode || '').toLowerCase().includes(q) ||
        (l.unitNumber || '').toLowerCase().includes(q) ||
        (l.propertyName || '').toLowerCase().includes(q)
      );
    });
  }

  get deleteMessage(): string {
    if (!this.deleteTarget) return '';
    return `Delete lease "${this.deleteTarget.leaseNumber}"? Deleting an active lease automatically updates the unit's occupancy status.`;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      leases: this.api.getLeases(),
      units: this.api.getUnits(),
      tenants: this.api.getTenants()
    }).subscribe({
      next: ({ leases, units, tenants }) => {
        this.leases = leases;
        this.units = units;
        this.tenants = tenants;
        this.loading = false;
      },
      error: (err) => {
        this.error = parseApiError(err, 'Failed to fetch leases.').message;
        this.loading = false;
      }
    });
  }

  countByStatus(status: LeaseStatus): number {
    return this.leases.filter((l) => l.leaseStatus === status).length;
  }

  openCreateModal(): void {
    this.editingId = null;
    this.editingOriginalStatus = null;
    this.formError = '';
    this.serverFieldErrors = {};

    const defaultUnit = this.units.find((u) => u.unitStatus === 'Vacant') || this.units[0];
    const today = this.formatDate(new Date());
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    nextYear.setDate(nextYear.getDate() - 1);

    const rent = Number(defaultUnit?.monthlyRent ?? 0);

    this.form.controls.leaseStatus.enable();
    this.form.reset({
      leaseNumber: '',
      unitId: defaultUnit?.unitId ?? 0,
      tenantId: this.tenants[0]?.tenantId ?? 0,
      startDate: today,
      endDate: this.formatDate(nextYear),
      monthlyRent: rent,
      depositAmount: rent * 3,
      leaseStatus: 'Active'
    });
    this.modalOpen = true;
  }

  openEditModal(lease: Lease): void {
    this.editingId = lease.leaseId ?? null;
    this.editingOriginalStatus = lease.leaseStatus;
    this.formError = '';
    this.serverFieldErrors = {};

    this.form.reset({
      leaseNumber: lease.leaseNumber,
      unitId: lease.unitId,
      tenantId: lease.tenantId,
      startDate: lease.startDate,
      endDate: lease.endDate,
      monthlyRent: lease.monthlyRent,
      depositAmount: lease.depositAmount,
      leaseStatus: lease.leaseStatus
    });

    if (lease.leaseStatus !== 'Active') {
      this.form.controls.leaseStatus.disable();
    } else {
      this.form.controls.leaseStatus.enable();
    }

    this.modalOpen = true;
  }

  onUnitSelected(): void {
    if (this.editingId !== null) return;
    const selectedId = this.form.controls.unitId.value;
    const unit = this.units.find((u) => u.unitId === selectedId);
    if (unit) {
      const rent = Number(unit.monthlyRent);
      this.form.patchValue({
        monthlyRent: rent,
        depositAmount: rent * 3
      });
    }
  }

  closeModal(): void {
    if (!this.saving) {
      this.modalOpen = false;
    }
  }

  saveLease(): void {
    this.formError = '';
    this.serverFieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: Lease = this.form.getRawValue();
    this.saving = true;

    const request$ = this.editingId
      ? this.api.updateLease(this.editingId, payload)
      : this.api.createLease(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.modalOpen = false;
        this.toast.success(this.editingId ? 'Lease updated.' : 'Lease created and unit occupancy synced.');
        this.loadData();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Could not save lease agreement.');
        this.formError = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      }
    });
  }

  promptDelete(lease: Lease): void {
    this.deleteTarget = lease;
    this.deleteError = '';
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.deleteTarget = null;
      this.deleteError = '';
    }
  }

  confirmDelete(): void {
    if (!this.deleteTarget?.leaseId) return;
    this.deleting = true;
    this.deleteError = '';

    this.api.deleteLease(this.deleteTarget.leaseId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toast.success('Lease deleted.');
        this.loadData();
      },
      error: (err) => {
        this.deleteError = parseApiError(err, 'Cannot delete this lease.').message;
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
    if (control.errors['min']) {
      if (field === 'unitId') return 'Please select a rental unit.';
      if (field === 'tenantId') return 'Please select a tenant.';
      return `Value must be greater than zero.`;
    }
    if (control.errors['maxlength']) {
      return `Maximum ${control.errors['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Invalid value.';
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
