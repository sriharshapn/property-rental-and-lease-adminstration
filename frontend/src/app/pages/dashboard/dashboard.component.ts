import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { DashboardSummary, Lease, RentalUnit } from '../../core/models/domain.models';
import { badgeClass, parseApiError } from '../../shared/utils/error.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>Portfolio Overview</h1>
        <p class="subtitle">Real-time occupancy, upcoming lease expirations, and maintenance status.</p>
      </div>
      <div class="header-actions">
        <a routerLink="/leases" class="btn-ghost">Manage Leases</a>
        <button type="button" class="btn-primary" [disabled]="loading" (click)="loadDashboard()">
          {{ loading ? 'Refreshing...' : 'Refresh Data' }}
        </button>
      </div>
    </div>

    <div *ngIf="loading" class="card state-box">
      <span class="spinner"></span>
      <span>Loading live metrics from backend...</span>
    </div>

    <div *ngIf="!loading && error" class="state-box error">
      <strong>Could not load dashboard metrics</strong>
      <p>{{ error }}</p>
      <button type="button" class="btn-ghost btn-sm" (click)="loadDashboard()">Retry Connection</button>
    </div>

    <ng-container *ngIf="!loading && !error && summary">
      <section class="kpi-grid">
        <div class="card kpi-card highlight">
          <span class="kpi-label">Active Leases</span>
          <strong class="kpi-value tabular-nums">{{ summary.activeLeases }}</strong>
          <span class="kpi-foot">{{ summary.totalTenants }} registered tenants</span>
        </div>

        <div class="card kpi-card interactive">
          <span class="kpi-label">Occupied Units</span>
          <strong class="kpi-value tabular-nums">{{ summary.occupiedUnits }}</strong>
          <span class="kpi-foot">of {{ summary.totalRentalUnits }} total units</span>
        </div>

        <div class="card kpi-card interactive">
          <span class="kpi-label">Vacant Units</span>
          <strong class="kpi-value tabular-nums">{{ summary.vacantUnits }}</strong>
          <span class="kpi-foot">across {{ summary.totalProperties }} properties</span>
        </div>

        <div class="card kpi-card interactive">
          <span class="kpi-label">Open Maintenance</span>
          <strong class="kpi-value tabular-nums">{{ summary.openMaintenanceRequests }}</strong>
          <span class="kpi-foot">awaiting resolution</span>
        </div>
      </section>

      <section class="card occupancy-card">
        <div class="occupancy-head">
          <div>
            <h2>Portfolio Occupancy Rate</h2>
            <p class="text-muted">Live share of units with an active lease agreement</p>
          </div>
          <div class="occupancy-pct tabular-nums">{{ occupancyPercent }}%</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" [style.width.%]="occupancyPercent"></div>
        </div>
        <div class="occupancy-meta tabular-nums">
          <span><strong>{{ summary.occupiedUnits }}</strong> Occupied</span>
          <span><strong>{{ summary.vacantUnits }}</strong> Vacant</span>
          <span><strong>{{ summary.totalProperties }}</strong> Properties</span>
        </div>
      </section>

      <div class="split-grid">
        <section class="card panel">
          <div class="panel-header">
            <h2>Expiring Leases (Next 30 Days)</h2>
            <span class="badge expiring">{{ expiringLeases.length }} upcoming</span>
          </div>
          <div class="data-table-wrapper" *ngIf="expiringLeases.length > 0; else emptyLeases">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lease #</th>
                  <th>Tenant</th>
                  <th>Unit</th>
                  <th>End Date</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let lease of expiringLeases">
                  <td class="mono font-medium">{{ lease.leaseNumber }}</td>
                  <td>{{ lease.tenantName || 'Tenant #' + lease.tenantId }}</td>
                  <td>
                    <div class="cell-stack">
                      <span class="cell-primary">{{ lease.unitNumber || 'Unit #' + lease.unitId }}</span>
                      <span *ngIf="lease.propertyName" class="cell-secondary">{{ lease.propertyName }}</span>
                    </div>
                  </td>
                  <td class="tabular-nums">{{ lease.endDate | date:'mediumDate' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #emptyLeases>
            <div class="empty-msg">No active leases are expiring in the next 30 days.</div>
          </ng-template>
        </section>

        <section class="card panel">
          <div class="panel-header">
            <h2>Vacant Units</h2>
            <span class="badge vacant">{{ vacantUnits.length }} available</span>
          </div>
          <div class="data-table-wrapper" *ngIf="vacantUnits.length > 0; else emptyUnits">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Unit</th>
                  <th>Layout</th>
                  <th>Monthly Rent</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let unit of vacantUnits">
                  <td>
                    <div class="cell-stack">
                      <span class="cell-primary">{{ unit.unitNumber }}</span>
                      <span *ngIf="unit.propertyName" class="cell-secondary">{{ unit.propertyName }}</span>
                    </div>
                  </td>
                  <td class="tabular-nums">{{ unit.bedrooms }} BR · Fl {{ unit.floor }}</td>
                  <td class="tabular-nums font-medium">{{ unit.monthlyRent | currency:'INR':'symbol':'1.0-0' }}</td>
                  <td><span class="badge" [ngClass]="toBadge(unit.unitStatus)">{{ unit.unitStatus }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #emptyUnits>
            <div class="empty-msg">All rental units are currently occupied.</div>
          </ng-template>
        </section>
      </div>
    </ng-container>
  `,
  styles: [`
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1.15rem;
      margin-bottom: 1.25rem;
    }

    .kpi-card {
      padding: 1.3rem 1.45rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;

      &.highlight {
        background: var(--accent-gradient);
        color: #ffffff;
        border: none;
        box-shadow: 0 8px 20px -6px rgba(15, 118, 110, 0.42);

        .kpi-label, .kpi-foot {
          color: rgba(255, 255, 255, 0.85);
        }
      }
    }

    .kpi-label {
      font-size: 0.74rem;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .kpi-value {
      font-size: 2rem;
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.025em;
    }

    .kpi-foot {
      font-size: 0.8rem;
      color: var(--text-muted);
      margin-top: 0.15rem;
    }

    .occupancy-card {
      padding: 1.25rem 1.45rem;
      margin-bottom: 1.25rem;
    }

    .occupancy-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 0.85rem;

      h2 {
        font-size: 0.98rem;
        font-weight: 600;
      }

      p {
        font-size: 0.82rem;
        margin-top: 0.1rem;
      }
    }

    .occupancy-pct {
      font-size: 1.45rem;
      font-weight: 700;
      color: var(--brand-primary);
      letter-spacing: -0.02em;
    }

    .progress-track {
      width: 100%;
      height: 10px;
      border-radius: 9999px;
      background: #e2e8f0;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: var(--accent-gradient);
      border-radius: 9999px;
      transition: width 0.35s ease;
    }

    .occupancy-meta {
      display: flex;
      gap: 1.5rem;
      flex-wrap: wrap;
      margin-top: 0.75rem;
      font-size: 0.82rem;
      color: var(--text-muted);

      strong {
        color: var(--text-main);
        font-weight: 600;
      }
    }

    .split-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
      gap: 1.15rem;
    }

    @media (max-width: 520px) {
      .split-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly toBadge = badgeClass;

  summary: DashboardSummary | null = null;
  expiringLeases: Lease[] = [];
  vacantUnits: RentalUnit[] = [];
  loading = true;
  error = '';

  get occupancyPercent(): number {
    if (!this.summary || this.summary.totalRentalUnits === 0) {
      return 0;
    }
    return Math.round((this.summary.occupiedUnits / this.summary.totalRentalUnits) * 100);
  }

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      summary: this.api.getDashboardSummary(),
      expiring: this.api.getExpiringLeases(),
      vacant: this.api.getVacantUnits()
    }).subscribe({
      next: ({ summary, expiring, vacant }) => {
        this.summary = summary;
        this.expiringLeases = expiring;
        this.vacantUnits = vacant;
        this.loading = false;
      },
      error: (err) => {
        this.error = parseApiError(err, 'Unable to load dashboard metrics.').message;
        this.loading = false;
      }
    });
  }
}
