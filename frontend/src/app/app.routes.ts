import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { PropertiesComponent } from './pages/properties/properties.component';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Sign In · PropLease'
  },
  { path: 'dashboard', canActivate: [authGuard], component: DashboardComponent, title: 'Dashboard · PropLease' },
  { path: 'properties', canActivate: [authGuard], component: PropertiesComponent, title: 'Properties · PropLease' },
  {
    path: 'units',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/units/units.component').then((m) => m.UnitsComponent),
    title: 'Rental Units · PropLease'
  },
  {
    path: 'tenants',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/tenants/tenants.component').then((m) => m.TenantsComponent),
    title: 'Tenants · PropLease'
  },
  {
    path: 'leases',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/leases/leases.component').then((m) => m.LeasesComponent),
    title: 'Leases · PropLease'
  },
  {
    path: 'maintenance',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/maintenance/maintenance.component').then((m) => m.MaintenanceComponent),
    title: 'Maintenance · PropLease'
  },
  { path: '**', redirectTo: 'dashboard' }
];
