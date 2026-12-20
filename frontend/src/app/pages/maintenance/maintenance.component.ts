import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import {
  MaintenancePriority,
  MaintenanceRequest,
  MaintenanceStatus,
  RentalUnit,
  Tenant
} from '../../core/models/domain.models';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { badgeClass, parseApiError } from '../../shared/utils/error.util';

@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ModalComponent, ConfirmDialogComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Maintenance Requests</h1>
        <p class="subtitle">Track repair tickets, update workflow statuses, and record resolution notes.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-ghost" (click)="loadData()">Refresh</button>
        <button
          type="button"
          class="btn-primary"
          [disabled]="units.length === 0 || tenants.length === 0"
          (click)="openCreateModal()"
        >
          + Log Request
        </button>
      </div>
    </div>

    <div class="summary-strip" *ngIf="!loading && !error">
      <div class="summary-chip">
        <span class="chip-label">Total Tickets</span>
        <span class="chip-value">{{ requests.length }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Open</span>
        <span class="chip-value">{{ countByStatus('Open') }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">In Progress</span>
        <span class="chip-value">{{ countByStatus('Assigned') + countByStatus('In Progress') }}</span>
      </div>
      <div class="summary-chip">
        <span class="chip-label">Resolved</span>
        <span class="chip-value">{{ countByStatus('Resolved') }}</span>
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
              placeholder="Search category, description, unit, or tenant..."
              [(ngModel)]="searchTerm"
            />
          </div>
          <select class="form-control filter-select" [(ngModel)]="statusFilter">
            <option value="ALL">All Statuses</option>
            <option *ngFor="let s of statuses" [value]="s">{{ s }}</option>
          </select>
          <select class="form-control filter-select" [(ngModel)]="priorityFilter">
            <option value="ALL">All Priorities</option>
            <option *ngFor="let p of priorities" [value]="p">{{ p }}</option>
          </select>
        </div>
        <span class="results-count tabular-nums">{{ filteredRequests.length }} shown</span>
      </div>

      <div *ngIf="loading" class="state-box">
        <span class="spinner"></span>
        <span>Loading maintenance requests...</span>
      </div>

      <div *ngIf="!loading && error" class="state-box error" style="margin: 1.25rem;">
        <strong>Unable to load maintenance requests</strong>
        <p>{{ error }}</p>
        <button type="button" class="btn-ghost btn-sm" (click)="loadData()">Retry</button>
      </div>

      <div *ngIf="!loading && !error && filteredRequests.length > 0" class="data-table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Unit / Tenant</th>
              <th>Issue</th>
              <th>Priority</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let req of filteredRequests">
              <td>
                <div class="cell-stack">
                  <span class="mono font-medium">#{{ req.requestId }}</span>
                  <span class="cell-secondary tabular-nums">{{ req.requestDate | date:'shortDate' }}</span>
                </div>
              </td>
              <td>
                <div class="cell-stack">
                  <span class="cell-primary">{{ req.unitNumber || 'Unit #' + req.unitId }}</span>
                  <span class="cell-secondary">{{ req.tenantName || 'Tenant #' + req.tenantId }}</span>
                </div>
              </td>
              <td class="issue-cell">
                <div class="cell-stack">
                  <span class="cell-primary">{{ req.issueCategory }}</span>
                  <span class="cell-secondary">{{ req.description }}</span>
                  <span *ngIf="req.resolutionNotes" class="resolution-note">Note: {{ req.resolutionNotes }}</span>
                </div>
              </td>
              <td>
                <span class="badge" [ngClass]="toBadge(req.priority)">{{ req.priority }}</span>
              </td>
              <td>
                <select
                  class="inline-select"
                  [ngModel]="req.status"
                  [disabled]="updatingId === req.requestId"
                  (ngModelChange)="quickStatusChange(req, $event)"
                  aria-label="Update status"
                >
                  <option *ngFor="let s of statuses" [value]="s">{{ s }}</option>
                </select>
              </td>
              <td>
                <div class="actions-cell">
                  <button type="button" class="btn-ghost btn-sm" (click)="openEditModal(req)">Edit</button>
                  <button type="button" class="btn-icon-danger" (click)="promptDelete(req)">Delete</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div *ngIf="!loading && !error && filteredRequests.length === 0" class="empty-msg">
        <p *ngIf="units.length === 0 || tenants.length === 0">Add at least one rental unit and one tenant before logging requests.</p>
        <p *ngIf="units.length > 0 && tenants.length > 0 && requests.length === 0">No maintenance requests logged yet.</p>
        <p *ngIf="requests.length > 0">No requests match your current filters.</p>
      </div>
    </section>

    <!-- Create / Edit Modal -->
    <app-modal
      [open]="modalOpen"
      [title]="editingId ? 'Update Maintenance Request' : 'Log Maintenance Request'"
      [subtitle]="editingId ? 'Adjust ticket priority, status, or add technician resolution notes.' : 'Submit a new repair or inspection request for a unit.'"
      size="lg"
      (closed)="closeModal()"
    >
      <div *ngIf="formError" class="form-banner-error">{{ formError }}</div>

      <form [formGroup]="form" (ngSubmit)="saveRequest()" id="maintenanceForm">
        <div class="form-grid">
          <div class="form-group">
            <label for="maintUnit">Rental Unit <span class="req">*</span></label>
            <select
              id="maintUnit"
              class="form-control"
              [class.is-invalid]="isInvalid('unitId')"
              formControlName="unitId"
            >
              <option [ngValue]="0" disabled>Select a unit</option>
              <option *ngFor="let u of units" [ngValue]="u.unitId">
                {{ u.unitNumber }} — {{ u.propertyName || 'Property #' + u.propertyId }}
              </option>
            </select>
            <span *ngIf="getFieldError('unitId')" class="field-error">{{ getFieldError('unitId') }}</span>
          </div>

          <div class="form-group">
            <label for="maintTenant">Reported By Tenant <span class="req">*</span></label>
            <select
              id="maintTenant"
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
            <label for="issueCategory">Issue Category <span class="req">*</span></label>
            <select
              id="issueCategory"
              class="form-control"
              [class.is-invalid]="isInvalid('issueCategory')"
              formControlName="issueCategory"
            >
              <option *ngFor="let c of categories" [value]="c">{{ c }}</option>
            </select>
            <span *ngIf="getFieldError('issueCategory')" class="field-error">{{ getFieldError('issueCategory') }}</span>
          </div>

          <div class="form-group">
            <label for="priority">Priority <span class="req">*</span></label>
            <select
              id="priority"
              class="form-control"
              [class.is-invalid]="isInvalid('priority')"
              formControlName="priority"
            >
              <option *ngFor="let p of priorities" [value]="p">{{ p }}</option>
            </select>
            <span *ngIf="getFieldError('priority')" class="field-error">{{ getFieldError('priority') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="status">Workflow Status <span class="req">*</span></label>
            <select
              id="status"
              class="form-control"
              [class.is-invalid]="isInvalid('status')"
              formControlName="status"
            >
              <option *ngFor="let s of statuses" [value]="s">{{ s }}</option>
            </select>
            <span *ngIf="getFieldError('status')" class="field-error">{{ getFieldError('status') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="description">Issue Description <span class="req">*</span></label>
            <textarea
              id="description"
              class="form-control"
              [class.is-invalid]="isInvalid('description')"
              formControlName="description"
              placeholder="Describe the issue clearly for the maintenance technician..."
            ></textarea>
            <span *ngIf="getFieldError('description')" class="field-error">{{ getFieldError('description') }}</span>
          </div>

          <div class="form-group span-2">
            <label for="resolutionNotes">Resolution / Assignment Notes</label>
            <textarea
              id="resolutionNotes"
              class="form-control"
              [class.is-invalid]="isInvalid('resolutionNotes')"
              formControlName="resolutionNotes"
              placeholder="Optional technician assignment details or resolution summary..."
            ></textarea>
            <span *ngIf="getFieldError('resolutionNotes')" class="field-error">{{ getFieldError('resolutionNotes') }}</span>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn-ghost" [disabled]="saving" (click)="closeModal()">Cancel</button>
        <button type="submit" form="maintenanceForm" class="btn-primary" [disabled]="saving">
          {{ saving ? 'Saving...' : (editingId ? 'Save Changes' : 'Submit Request') }}
        </button>
      </div>
    </app-modal>

    <app-confirm-dialog
      [open]="deleteTarget !== null"
      title="Delete Maintenance Request"
      [message]="deleteMessage"
      [busy]="deleting"
      [errorMessage]="deleteError"
      (cancelled)="cancelDelete()"
      (confirmed)="confirmDelete()"
    ></app-confirm-dialog>
  `,
  styles: [`
    .issue-cell {
      max-width: 340px;
    }

    .resolution-note {
      font-size: 0.75rem;
      color: var(--brand-primary);
      font-weight: 500;
      margin-top: 0.15rem;
    }
  `]
})
export class MaintenanceComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  readonly toBadge = badgeClass;

  readonly statuses: MaintenanceStatus[] = ['Open', 'Assigned', 'In Progress', 'Resolved'];
  readonly priorities: MaintenancePriority[] = ['Low', 'Medium', 'High', 'Urgent'];
  readonly categories: string[] = [
    'Plumbing',
    'Electrical',
    'HVAC',
    'Carpentry',
    'Appliances',
    'Painting',
    'Security',
    'General'
  ];

  requests: MaintenanceRequest[] = [];
  units: RentalUnit[] = [];
  tenants: Tenant[] = [];
  loading = true;
  error = '';

  searchTerm = '';
  statusFilter = 'ALL';
  priorityFilter = 'ALL';
  updatingId: number | null = null;

  modalOpen = false;
  editingId: number | null = null;
  editingRequestDate?: string;
  saving = false;
  formError = '';
  serverFieldErrors: Record<string, string> = {};

  deleteTarget: MaintenanceRequest | null = null;
  deleting = false;
  deleteError = '';

  readonly form = this.fb.nonNullable.group({
    unitId: [0, [Validators.required, Validators.min(1)]],
    tenantId: [0, [Validators.required, Validators.min(1)]],
    issueCategory: ['Plumbing', [Validators.required, Validators.maxLength(60)]],
    description: ['', [Validators.required, Validators.maxLength(1000)]],
    priority: ['Medium' as MaintenancePriority, [Validators.required]],
    status: ['Open' as MaintenanceStatus, [Validators.required]],
    resolutionNotes: ['', [Validators.maxLength(1000)]]
  });

  get filteredRequests(): MaintenanceRequest[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.requests.filter((r) => {
      if (this.statusFilter !== 'ALL' && r.status !== this.statusFilter) return false;
      if (this.priorityFilter !== 'ALL' && r.priority !== this.priorityFilter) return false;
      if (!q) return true;
      return (
        r.issueCategory.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.resolutionNotes || '').toLowerCase().includes(q) ||
        (r.unitNumber || '').toLowerCase().includes(q) ||
        (r.tenantName || '').toLowerCase().includes(q)
      );
    });
  }

  get deleteMessage(): string {
    if (!this.deleteTarget) return '';
    return `Delete maintenance request #${this.deleteTarget.requestId} (${this.deleteTarget.issueCategory})?`;
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      requests: this.api.getMaintenanceRequests(),
      units: this.api.getUnits(),
      tenants: this.api.getTenants()
    }).subscribe({
      next: ({ requests, units, tenants }) => {
        this.requests = requests;
        this.units = units;
        this.tenants = tenants;
        this.loading = false;
      },
      error: (err) => {
        this.error = parseApiError(err, 'Failed to fetch maintenance requests.').message;
        this.loading = false;
      }
    });
  }

  countByStatus(status: MaintenanceStatus): number {
    return this.requests.filter((r) => r.status === status).length;
  }

  quickStatusChange(req: MaintenanceRequest, newStatus: MaintenanceStatus): void {
    if (!req.requestId || req.status === newStatus) return;
    this.updatingId = req.requestId;

    const payload: MaintenanceRequest = {
      unitId: req.unitId,
      tenantId: req.tenantId,
      requestDate: req.requestDate,
      issueCategory: req.issueCategory,
      description: req.description,
      priority: req.priority,
      status: newStatus,
      resolutionNotes: req.resolutionNotes ?? null
    };

    this.api.updateMaintenanceRequest(req.requestId, payload).subscribe({
      next: (updated) => {
        this.requests = this.requests.map((item) => (item.requestId === updated.requestId ? updated : item));
        this.updatingId = null;
        this.toast.success(`Ticket #${updated.requestId} marked as ${updated.status}.`);
      },
      error: (err) => {
        this.toast.error(parseApiError(err, 'Could not update status.').message);
        this.updatingId = null;
      }
    });
  }

  openCreateModal(): void {
    this.editingId = null;
    this.editingRequestDate = undefined;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      unitId: this.units[0]?.unitId ?? 0,
      tenantId: this.tenants[0]?.tenantId ?? 0,
      issueCategory: 'Plumbing',
      description: '',
      priority: 'Medium',
      status: 'Open',
      resolutionNotes: ''
    });
    this.modalOpen = true;
  }

  openEditModal(req: MaintenanceRequest): void {
    this.editingId = req.requestId ?? null;
    this.editingRequestDate = req.requestDate;
    this.formError = '';
    this.serverFieldErrors = {};
    this.form.reset({
      unitId: req.unitId,
      tenantId: req.tenantId,
      issueCategory: req.issueCategory,
      description: req.description,
      priority: req.priority,
      status: req.status,
      resolutionNotes: req.resolutionNotes ?? ''
    });
    this.modalOpen = true;
  }

  closeModal(): void {
    if (!this.saving) {
      this.modalOpen = false;
    }
  }

  saveRequest(): void {
    this.formError = '';
    this.serverFieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: MaintenanceRequest = {
      unitId: raw.unitId,
      tenantId: raw.tenantId,
      requestDate: this.editingRequestDate,
      issueCategory: raw.issueCategory,
      description: raw.description,
      priority: raw.priority,
      status: raw.status,
      resolutionNotes: raw.resolutionNotes.trim() ? raw.resolutionNotes.trim() : null
    };

    this.saving = true;
    const request$ = this.editingId
      ? this.api.updateMaintenanceRequest(this.editingId, payload)
      : this.api.createMaintenanceRequest(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.modalOpen = false;
        this.toast.success(this.editingId ? 'Maintenance request updated.' : 'Maintenance request logged.');
        this.loadData();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Could not save maintenance request.');
        this.formError = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      }
    });
  }

  promptDelete(req: MaintenanceRequest): void {
    this.deleteTarget = req;
    this.deleteError = '';
  }

  cancelDelete(): void {
    if (!this.deleting) {
      this.deleteTarget = null;
      this.deleteError = '';
    }
  }

  confirmDelete(): void {
    if (!this.deleteTarget?.requestId) return;
    this.deleting = true;
    this.deleteError = '';

    this.api.deleteMaintenanceRequest(this.deleteTarget.requestId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toast.success('Maintenance request deleted.');
        this.loadData();
      },
      error: (err) => {
        this.deleteError = parseApiError(err, 'Cannot delete this maintenance request.').message;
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
      return field === 'unitId' ? 'Please select a rental unit.' : 'Please select a tenant.';
    }
    if (control.errors['maxlength']) {
      return `Maximum ${control.errors['maxlength'].requiredLength} characters allowed.`;
    }
    return 'Invalid value.';
  }
}
