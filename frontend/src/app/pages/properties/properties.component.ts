import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { Property } from '../../core/models/domain.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { parseApiError } from '../../shared/utils/error.util';

@Component({
  selector: 'app-properties',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ModalComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Properties</h1>
        <p class="subtitle">Manage residential buildings, complexes, cities, and assigned property managers.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-ghost" (click)="loadProperties()">Refresh</button>
        <button type="button" class="btn-primary" (click)="openCreateModal()">+ Add Property</button>
      </div>
    </div>

    <div class="summary-strip" *ngIf="!loading && !error">
      <div class="summary-chip">
        <span class="chip-label">Total Properties</span>
        <span class="chip-value">{{ properties.length }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Active</span>
        <span class="chip-value">{{ activeCount }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Inactive</span>
        <span class="chip-value">{{ properties.length - activeCount }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Cities</span>
        <span class="chip-value">{{ cityCount }}</span>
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
              placeholder="Search code, name, city, or manager..."
              [(ngModel)]="searchTerm"
            />
          </div>
          <select class="form-control filter-select" [(ngModel)]="statusFilter">
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>
        </div>
        <span class="results-count tabular-nums">{{ filteredProperties.length }} shown</span>
      </div>

      <div *ngIf="loading" class="state-box">
        <span class="spinner"></span>
        <span>Loading properties...</span>
      </div>

      <div *ngIf="!loading && error" class="state-box error" style="margin: 1.25rem;">
        <strong>Unable to load properties</strong>
        <p>{{ error }}</p>
        <button type="button" class="btn-ghost btn-sm" (click)="loadProperties()">Retry</button>
      </div>

      <div *ngIf="!loading && !error && filteredProperties.length > 0" class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Property</th>
              <th>Location</th>
              <th>Manager</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let property of filteredProperties">
              <td class="mono font-medium">{{ property.propertyCode }}</td>
              <td>
                <div class="cell-stack">
                  <span class="cell-primary">{{ property.propertyName }}</span>
                  <span class="cell-secondary">{{ property.propertyType }}</span>
                </div>
              </td>
              <td>
                <div class="cell-stack">
                  <span>{{ property.city }}</span>
                  <span class="cell-secondary">{{ property.address }}</span>
                </div>
              </td>
              <td>{{ property.managerName }}</td>
              <td>
                <span class="badge" [ngClass]="property.active ? 'active' : 'inactive'">
                  {{ property.active ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td>
                <div class="actions-cell">
                  <button type="button" class="btn-ghost btn-sm" (click)="openEditModal(property)">Edit</button>
                  <button type="button" class="btn-icon-danger" (click)="promptDelete(property)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && !error && filteredProperties.length === 0" class="empty-msg">
        <p>{{ properties.length === 0 ? 'No properties added yet.' : 'No properties match your current filter.' }}</p>
        <button *ngIf="properties.length === 0" type="button" class="btn-primary btn-sm" (click)="openCreateModal()">
          Add First Property
        </button>
      </div>
    </section>

    <!-- Create / Edit Modal -->
    <app-modal
      [open]="modalOpen"
      [title]="editingId ? 'Edit Property' : 'Add Property'"
      [subtitle]="editingId ? 'Update property details and management assignment.' : 'Register a new property in your portfolio.'"
      (closed)="closeModal()"
    >
      <div *ngIf="formError" class="form-banner-error">{{ formError }}</div>

      <form [formGroup]="form" (ngSubmit)="saveProperty()" id="propertyForm">
        <div class="form-grid">
          <div class="form-group">
            <label for="propertyCode">Property Code <span class="req">*</span></label>
            <input
              id="propertyCode"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('propertyCode')"
              formControlName="propertyCode"
              placeholder="e.g. PROP-104"
            />
            <span *ngIf="getFieldError('propertyCode')" class="field-error">{{ getFieldError('propertyCode') }}</span>
          </div>

          <div class="form-group">
            <label for="propertyType">Property Type <span class="req">*</span></label>
            <select
              id="propertyType"
              class="form-control"
              [class.is-invalid]="isInvalid('propertyType')"
              formControlName="propertyType"
            >
              <option value="Apartment Complex">Apartment Complex</option>
              <option value="Residential Villa">Residential Villa</option>
              <option value="Mixed Use">Mixed Use</option>
              <option value="Commercial">Commercial</option>
              <option value="Townhouse">Townhouse</option>
            </select>
            <span *ngIf="getFieldError('propertyType')" class="field-error">{{ getFieldError('propertyType') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="propertyName">Property Name <span class="req">*</span></label>
            <input
              id="propertyName"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('propertyName')"
              formControlName="propertyName"
              placeholder="e.g. Greenview Towers"
            />
            <span *ngIf="getFieldError('propertyName')" class="field-error">{{ getFieldError('propertyName') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="address">Street Address <span class="req">*</span></label>
            <input
              id="address"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('address')"
              formControlName="address"
              placeholder="e.g. 77 Park Lane"
            />
            <span *ngIf="getFieldError('address')" class="field-error">{{ getFieldError('address') }}</span>
          </div>

          <div class="form-group">
            <label for="city">City <span class="req">*</span></label>
            <input
              id="city"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('city')"
              formControlName="city"
              placeholder="e.g. Bengaluru"
            />
            <span *ngIf="getFieldError('city')" class="field-error">{{ getFieldError('city') }}</span>
          </div>

          <div class="form-group">
            <label for="managerName">Manager Name <span class="req">*</span></label>
            <input
              id="managerName"
              type="text"
              class="form-control"
              [class.is-invalid]="isInvalid('managerName')"
              formControlName="managerName"
              placeholder="e.g. Suresh Bhat"
            />
            <span *ngIf="getFieldError('managerName')" class="field-error">{{ getFieldError('managerName') }}</span>
          </div>

          <div class="form-group span-2">
            <label class="checkbox-row">
              <input type="checkbox" formControlName="active" />
              <span>Property is active and open for unit leasing</span>
            </label>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn-ghost" [disabled]="saving" (click)="closeModal()">Cancel</button>
        <button type="submit" form="propertyForm" class="btn-primary" [disabled]="saving">
          {{ saving ? 'Saving...' : (editingId ? 'Save Changes' : 'Create Property') }}
        </button>
      </div>
    </app-modal>

    <!-- Delete Confirmation -->
    <app-confirm-dialog
      [open]="deleteTarget !== null"
      title="Delete Property"
      [message]="deleteMessage"
      [busy]="deleting"
      [errorMessage]="deleteError"
      (cancelled)="cancelDelete()"
      (confirmed)="confirmDelete()"
    ></app-confirm-dialog>
  `
})
export class PropertiesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  properties: Property[] = [];
  loading = true;
  error = '';
  searchTerm = '';
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';

  modalOpen = false;
  editingId: number | null = null;
  saving = false;
  formError = '';
  serverFieldErrors: Record<string, string> = {};

  deleteTarget: Property | null = null;
  deleting = false;
  deleteError = '';

  readonly form = this.fb.nonNullable.group({
    propertyCode: ['', [Validators.required, Validators.maxLength(30)]],
    propertyName: ['', [Validators.required, Validators.maxLength(150)]],
    propertyType: ['Apartment Complex', [Validators.required, Validators.maxLength(50)]],
    address: ['', [Validators.required, Validators.maxLength(255)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    managerName: ['', [Validators.required, Validators.maxLength(100)]],
    active: [true]
  });

  get activeCount(): number {
    return this.properties.filter((p) => p.active).length;
  }

  get cityCount(): number {
    return new Set(this.properties.map((p) => p.city.trim().toLowerCase())).size;
  }

  get filteredProperties(): Property[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.properties.filter((p) => {
      if (this.statusFilter === 'ACTIVE' && !p.active) return false;
      if (this.statusFilter === 'INACTIVE' && p.active) return false;
      if (!q) return true;
      return (
        p.propertyCode.toLowerCase().includes(q) ||
        p.propertyName.toLowerCase().includes(q) ||
        p.propertyType.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.managerName.toLowerCase().includes(q)
      );
    });
  }

  get deleteMessage(): string {
    if (!this.deleteTarget) return '';
    return `Are you sure you want to delete "${this.deleteTarget.propertyName}" (${this.deleteTarget.propertyCode})? Properties that still contain rental units cannot be deleted.`;
  }

  ngOnInit(): void {
    this.loadProperties();
  }

  loadProperties(): void {
    this.loading = true;
    this.error = '';
    this.api.getProperties().subscribe({
      next: (data) => {
        this.properties = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = parseApiError(err, 'Failed to fetch properties.').message;
        this.loading = false;
      }
    });
  }

  openCreateModal(): void {
    this.editingId = null;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      propertyCode: '',
      propertyName: '',
      propertyType: 'Apartment Complex',
      address: '',
      city: '',
      managerName: '',
      active: true
    });
    this.modalOpen = true;
  }

  openEditModal(property: Property): void {
    this.editingId = property.propertyId ?? null;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      propertyCode: property.propertyCode,
      propertyName: property.propertyName,
      propertyType: property.propertyType,
      address: property.address,
      city: property.city,
      managerName: property.managerName,
      active: property.active
    });
    this.modalOpen = true;
  }

  closeModal(): void {
    if (!this.saving) {
      this.modalOpen = false;
    }
  }

  saveProperty(): void {
    this.formError = '';
    this.serverFieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: Property = this.form.getRawValue();
    this.saving = true;

    const request$ = this.editingId
      ? this.api.updateProperty(this.editingId, payload)
      : this.api.createProperty(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.modalOpen = false;
        this.toast.success(this.editingId ? 'Property updated successfully.' : 'Property created successfully.');
        this.loadProperties();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Could not save property.');
        this.formError = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      }
    });
  }

  promptDelete(property: Property): void {
    this.deleteTarget = property;
    this.deleteError = '';
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.deleteTarget = null;
      this.deleteError = '';
    }
  }

  confirmDelete(): void {
    if (!this.deleteTarget?.propertyId) return;
    this.deleting = true;
    this.deleteError = '';

    this.api.deleteProperty(this.deleteTarget.propertyId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toast.success('Property deleted.');
        this.loadProperties();
      },
      error: (err) => {
        this.deleteError = parseApiError(err, 'Cannot delete this property.').message;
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
    if (control.errors['maxlength']) {
      return `Maximum ${control.errors['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Invalid value.';
  }
}
