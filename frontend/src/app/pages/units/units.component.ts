import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Property, RentalUnit, UnitStatus } from '../../core/models/domain.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { badgeClass, parseApiError } from '../../shared/utils/error.util';

@Component({
  selector: 'app-units',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ModalComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Rental Units</h1>
        <p class="subtitle">Track individual apartments, floors, monthly rent rates, and live occupancy status.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-ghost" (click)="loadData()">Refresh</button>
        <button type="button" class="btn-primary" [disabled]="properties.length === 0" (click)="openCreateModal()">
          + Add Unit
        </button>
      </div>
    </div>

    <div class="summary-strip" *ngIf="!loading && !error">
      <div class="summary-chip">
        <span class="chip-label">Total Units</span>
        <span class="chip-value">{{ units.length }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Occupied</span>
        <span class="chip-value">{{ countByStatus('Occupied') }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Vacant</span>
        <span class="chip-value">{{ countByStatus('Vacant') }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Avg. Monthly Rent</span>
        <span class="chip-value">{{ avgRent | currency:'INR':'symbol':'1.0-0' }}</span>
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
              placeholder="Search unit number or property..."
              [(ngModel)]="searchTerm"
            />
          </div>
          <select class="form-control filter-select" [(ngModel)]="propertyFilter">
            <option value="ALL">All Properties</option>
            <option *ngFor="let p of properties" [value]="p.propertyId">{{ p.propertyName }}</option>
          </select>
          <select class="form-control filter-select" [(ngModel)]="statusFilter">
            <option value="ALL">All Statuses</option>
            <option value="Vacant">Vacant</option>
            <option value="Occupied">Occupied</option>
            <option value="Under Maintenance">Under Maintenance</option>
          </select>
        </div>
        <span class="results-count tabular-nums">{{ filteredUnits.length }} shown</span>
      </div>

      <div *ngIf="loading" class="state-box">
        <span class="spinner"></span>
        <span>Loading rental units...</span>
      </div>

      <div *ngIf="!loading && error" class="state-box error" style="margin: 1.25rem;">
        <strong>Unable to load rental units</strong>
        <p>{{ error }}</p>
        <button type="button" class="btn-ghost btn-sm" (click)="loadData()">Retry</button>
      </div>

      <div *ngIf="!loading && !error && filteredUnits.length > 0" class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Unit</th>
              <th>Property</th>
              <th>Floor</th>
              <th>Bedrooms</th>
              <th>Monthly Rent</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let unit of filteredUnits">
              <td class="mono font-medium">{{ unit.unitNumber }}</td>
              <td>
                <div class="cell-stack">
                  <span class="cell-primary">{{ unit.propertyName || getPropertyName(unit.propertyId) }}</span>
                  <span *ngIf="unit.propertyCode" class="cell-secondary mono">{{ unit.propertyCode }}</span>
                </div>
              </td>
              <td class="tabular-nums">Floor {{ unit.floor }}</td>
              <td class="tabular-nums">{{ unit.bedrooms }} BR</td>
              <td class="tabular-nums font-medium">{{ unit.monthlyRent | currency:'INR':'symbol':'1.0-0' }}</td>
              <td>
                <span class="badge" [ngClass]="toBadge(unit.unitStatus)">{{ unit.unitStatus }}</span>
              </td>
              <td>
                <div class="actions-cell">
                  <button type="button" class="btn-ghost btn-sm" (click)="openEditModal(unit)">Edit</button>
                  <button type="button" class="btn-icon-danger" (click)="promptDelete(unit)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && !error && filteredUnits.length === 0" class="empty-msg">
        <p *ngIf="properties.length === 0">Create a property first before adding rental units.</p>
        <p *ngIf="properties.length > 0 && units.length === 0">No rental units registered yet.</p>
        <p *ngIf="units.length > 0">No units match your current filters.</p>
      </div>
    </section>

    <!-- Create / Edit Modal -->
    <app-modal
      [open]="modalOpen"
      [title]="editingId ? 'Edit Rental Unit' : 'Add Rental Unit'"
      [subtitle]="editingId ? 'Update pricing, layout, or status for this unit.' : 'Occupancy updates automatically when an active lease is created.'"
      (closed)="closeModal()"
    >
      <div *ngIf="formError" class="form-banner-error">{{ formError }}</div>

      <form [formGroup]="form" (ngSubmit)="saveUnit()" id="unitForm">
        <div class="form-grid">
          <div class="form-group span-2">
            <label for="unitProperty">Property <span class="req">*</span></label>
            <select
              id="unitProperty"
              class="form-control"
              [class.is-invalid]="isInvalid('propertyId')"
              formControlName="propertyId"
            >
              <option [ngValue]="0" disabled>Select a property</option>
              <option *ngFor="let p of properties" [ngValue]="p.propertyId">
                {{ p.propertyCode }} — {{ p.propertyName }} ({{ p.city }})
              </option>
            </select>
            <span *ngIf="getFieldError('propertyId')" class="field-error">{{ getFieldError('propertyId') }}</span>
          </div>

          <div class="form-group">
            <label for="unitNumber">Unit Number <span class="req">*</span></label>
            <input
              id="unitNumber"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('unitNumber')"
              formControlName="unitNumber"
              placeholder="e.g. A-202"
            />
            <span *ngIf="getFieldError('unitNumber')" class="field-error">{{ getFieldError('unitNumber') }}</span>
          </div>

          <div class="form-group">
            <label for="unitStatus">Status <span class="req">*</span></label>
            <select
              id="unitStatus"
              class="form-control"
              [class.is-invalid]="isInvalid('unitStatus')"
              formControlName="unitStatus"
            >
              <option value="Vacant">Vacant</option>
              <option *ngIf="editingId !== null" value="Occupied">Occupied</option>
              <option value="Under Maintenance">Under Maintenance</option>
            </select>
            <span *ngIf="!editingId" class="form-hint">New units start Vacant or Under Maintenance.</span>
            <span *ngIf="getFieldError('unitStatus')" class="field-error">{{ getFieldError('unitStatus') }}</span>
          </div>

          <div class="form-group">
            <label for="floor">Floor <span class="req">*</span></label>
            <input
              id="floor"
              type="number"
              class="form-control"
              [class.is-invalid]="isInvalid('floor')"
              formControlName="floor"
              min="0"
            />
            <span *ngIf="getFieldError('floor')" class="field-error">{{ getFieldError('floor') }}</span>
          </div>

          <div class="form-group">
            <label for="bedrooms">Bedrooms <span class="req">*</span></label>
            <input
              id="bedrooms"
              type="number"
              class="form-control"
              [class.is-invalid]="isInvalid('bedrooms')"
              formControlName="bedrooms"
              min="0"
            />
            <span *ngIf="getFieldError('bedrooms')" class="field-error">{{ getFieldError('bedrooms') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="monthlyRent">Monthly Rent (INR) <span class="req">*</span></label>
            <input
              id="monthlyRent"
              type="number"
              step="0.01"
              class="form-control"
              [class.is-invalid]="isInvalid('monthlyRent')"
              formControlName="monthlyRent"
              placeholder="e.g. 18500"
            />
            <span *ngIf="getFieldError('monthlyRent')" class="field-error">{{ getFieldError('monthlyRent') }}</span>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn-ghost" [disabled]="saving" (click)="closeModal()">Cancel</button>
        <button type="submit" form="unitForm" class="btn-primary" [disabled]="saving">
          {{ saving ? 'Saving...' : (editingId ? 'Save Changes' : 'Create Unit') }}
        </button>
      </div>
    </app-modal>

    <app-confirm-dialog
      [open]="deleteTarget !== null"
      title="Delete Rental Unit"
      [message]="deleteMessage"
      [busy]="deleting"
      [errorMessage]="deleteError"
      (cancelled)="cancelDelete()"
      (confirmed)="confirmDelete()"
    ></app-confirm-dialog>
  `
})
export class UnitsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly toBadge = badgeClass;

  units: RentalUnit[] = [];
  properties: Property[] = [];
  loading = true;
  error = '';

  searchTerm = '';
  propertyFilter = 'ALL';
  statusFilter = 'ALL';

  modalOpen = false;
  editingId: number | null = null;
  saving = false;
  formError = '';
  serverFieldErrors: Record<string, string> = {};

  deleteTarget: RentalUnit | null = null;
  deleting = false;
  deleteError = '';

  readonly form = this.fb.nonNullable.group({
    propertyId: [0, [Validators.required, Validators.min(1)]],
    unitNumber: ['', [Validators.required, Validators.maxLength(30)]],
    floor: [1, [Validators.required, Validators.min(0)]],
    bedrooms: [2, [Validators.required, Validators.min(0)]],
    monthlyRent: [15000, [Validators.required, Validators.min(0.01)]],
    unitStatus: ['Vacant' as UnitStatus, [Validators.required]]
  });

  get avgRent(): number {
    if (this.units.length === 0) return 0;
    return this.units.reduce((sum, u) => sum + Number(u.monthlyRent || 0), 0) / this.units.length;
  }

  get filteredUnits(): RentalUnit[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.units.filter((u) => {
      if (this.propertyFilter !== 'ALL' && String(u.propertyId) !== this.propertyFilter) return false;
      if (this.statusFilter !== 'ALL' && u.unitStatus !== this.statusFilter) return false;
      if (!q) return true;
      return (
        u.unitNumber.toLowerCase().includes(q) ||
        (u.propertyName || '').toLowerCase().includes(q) ||
        (u.propertyCode || '').toLowerCase().includes(q)
      );
    });
  }

  get deleteMessage(): string {
    if (!this.deleteTarget) return '';
    return `Delete unit "${this.deleteTarget.unitNumber}"? Units with existing lease history or maintenance requests cannot be deleted.`;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      units: this.api.getUnits(),
      properties: this.api.getProperties()
    }).subscribe({
      next: ({ units, properties }) => {
        this.units = units;
        this.properties = properties;
        this.loading = false;
      },
      error: (err) => {
        this.error = parseApiError(err, 'Failed to fetch rental units.').message;
        this.loading = false;
      }
    });
  }

  countByStatus(status: UnitStatus): number {
    return this.units.filter((u) => u.unitStatus === status).length;
  }

  getPropertyName(propertyId: number): string {
    return this.properties.find((p) => p.propertyId === propertyId)?.propertyName || `Property #${propertyId}`;
  }

  openCreateModal(): void {
    this.editingId = null;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      propertyId: this.properties[0]?.propertyId ?? 0,
      unitNumber: '',
      floor: 1,
      bedrooms: 2,
      monthlyRent: 15000,
      unitStatus: 'Vacant'
    });
    this.modalOpen = true;
  }

  openEditModal(unit: RentalUnit): void {
    this.editingId = unit.unitId ?? null;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      propertyId: unit.propertyId,
      unitNumber: unit.unitNumber,
      floor: unit.floor,
      bedrooms: unit.bedrooms,
      monthlyRent: unit.monthlyRent,
      unitStatus: unit.unitStatus
    });
    this.modalOpen = true;
  }

  closeModal(): void {
    if (!this.saving) {
      this.modalOpen = false;
    }
  }

  saveUnit(): void {
    this.formError = '';
    this.serverFieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: RentalUnit = this.form.getRawValue();
    this.saving = true;

    const request$ = this.editingId
      ? this.api.updateUnit(this.editingId, payload)
      : this.api.createUnit(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.modalOpen = false;
        this.toast.success(this.editingId ? 'Rental unit updated.' : 'Rental unit created.');
        this.loadData();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Could not save rental unit.');
        this.formError = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      }
    });
  }

  promptDelete(unit: RentalUnit): void {
    this.deleteTarget = unit;
    this.deleteError = '';
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.deleteTarget = null;
      this.deleteError = '';
    }
  }

  confirmDelete(): void {
    if (!this.deleteTarget?.unitId) return;
    this.deleting = true;
    this.deleteError = '';

    this.api.deleteUnit(this.deleteTarget.unitId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toast.success('Rental unit deleted.');
        this.loadData();
      },
      error: (err) => {
        this.deleteError = parseApiError(err, 'Cannot delete this rental unit.').message;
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
      return field === 'propertyId' ? 'Please select a property.' : `Value must be at least ${control.errors['min'].min}.`;
    }
    if (control.errors['maxlength']) {
      return `Maximum ${control.errors['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Invalid value.';
  }
}
