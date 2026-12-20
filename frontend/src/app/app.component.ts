import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ToastService } from './core/services/toast.service';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ToastContainerComponent],
  template: `
    <ng-container *ngIf="isLoginRoute(); else appShell">
      <router-outlet></router-outlet>
    </ng-container>

    <ng-template #appShell>
      <div class="app-shell">
      <div class="mobile-scrim" *ngIf="mobileMenuOpen" (click)="mobileMenuOpen = false"></div>

      <aside class="sidebar" [class.open]="mobileMenuOpen">
        <div class="brand">
          <div class="brand-mark">PL</div>
          <div>
            <div class="brand-title">PropLease</div>
            <div class="brand-sub">Admin Console</div>
          </div>
        </div>

        <div class="nav-section-label">Workspace</div>
        <nav class="nav-list" aria-label="Primary navigation">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen = false">
            <svg viewBox="0 0 24 24" class="nav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="9" rx="1.5"/>
              <rect x="14" y="3" width="7" height="5" rx="1.5"/>
              <rect x="14" y="12" width="7" height="9" rx="1.5"/>
              <rect x="3" y="16" width="7" height="5" rx="1.5"/>
            </svg>
            <span>Dashboard</span>
          </a>

          <a routerLink="/properties" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen = false">
            <svg viewBox="0 0 24 24" class="nav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 21h18"/>
              <path d="M5 21V7l7-4 7 4v14"/>
              <path d="M9 10h1M14 10h1M9 14h1M14 14h1"/>
              <path d="M10 21v-3h4v3"/>
            </svg>
            <span>Properties</span>
          </a>

          <a routerLink="/units" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen = false">
            <svg viewBox="0 0 24 24" class="nav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 20V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14"/>
              <path d="M2 20h20"/>
              <path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 20v-4h4v4"/>
            </svg>
            <span>Rental Units</span>
          </a>

          <a routerLink="/tenants" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen = false">
            <svg viewBox="0 0 24 24" class="nav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="8" r="3.5"/>
              <path d="M2.5 20a6.5 6.5 0 0 1 13 0"/>
              <path d="M16 11a3 3 0 1 0 0-6"/>
              <path d="M18.5 20a5 5 0 0 0-3-4.5"/>
            </svg>
            <span>Tenants</span>
          </a>

          <a routerLink="/leases" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen = false">
            <svg viewBox="0 0 24 24" class="nav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <path d="M14 2v6h6"/>
              <path d="M8 13h8M8 17h5"/>
            </svg>
            <span>Leases</span>
          </a>

          <a routerLink="/maintenance" routerLinkActive="active" class="nav-item" (click)="mobileMenuOpen = false">
            <svg viewBox="0 0 24 24" class="nav-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.4-.6-.6-2.4 2.3-2.3z"/>
            </svg>
            <span>Maintenance</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="env-pill">
            <span class="env-dot"></span>
            <span>API: localhost:8080</span>
          </div>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-toggle" (click)="mobileMenuOpen = !mobileMenuOpen" aria-label="Toggle menu">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
            <span class="workspace-tag">Property Rental &amp; Lease Administration</span>
          </div>
          <div class="topbar-right">
            <span class="env-chip">Local Dev</span>
            <div class="avatar" title="Administrator">AD</div>
            <button type="button" class="btn-ghost btn-sm" (click)="logout()" aria-label="Log out">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main class="content">
          <router-outlet></router-outlet>
        </main>
      </div>
      </div>
    </ng-template>

    <app-toast-container></app-toast-container>
  `,
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  mobileMenuOpen = false;
  readonly isLoginRoute = signal(this.checkIsLoginRoute(this.router.url));

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.isLoginRoute.set(this.checkIsLoginRoute(event.urlAfterRedirects));
        this.mobileMenuOpen = false;
      });
  }

  logout(): void {
    this.authService.logout();
    this.toast.info('Signed out.');
    this.router.navigate(['/login']);
  }

  private checkIsLoginRoute(url: string): boolean {
    return url.split('?')[0].split('#')[0] === '/login';
  }
}
