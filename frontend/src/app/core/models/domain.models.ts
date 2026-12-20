export type UnitStatus = 'Vacant' | 'Occupied' | 'Under Maintenance';
export type LeaseStatus = 'Active' | 'Expired' | 'Cancelled' | 'Completed';
export type MaintenanceStatus = 'Open' | 'Assigned' | 'In Progress' | 'Resolved';
export type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface Property {
  propertyId?: number;
  propertyCode: string;
  propertyName: string;
  propertyType: string;
  address: string;
  city: string;
  managerName: string;
  active: boolean;
}

export interface RentalUnit {
  unitId?: number;
  propertyId: number;
  propertyName?: string;
  propertyCode?: string;
  unitNumber: string;
  floor: number;
  bedrooms: number;
  monthlyRent: number;
  unitStatus: UnitStatus;
}

export interface Tenant {
  tenantId?: number;
  tenantCode: string;
  fullName: string;
  phone: string;
  email: string;
  currentAddress: string;
}

export interface Lease {
  leaseId?: number;
  leaseNumber: string;
  unitId: number;
  unitNumber?: string;
  propertyName?: string;
  tenantId: number;
  tenantName?: string;
  tenantCode?: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
  leaseStatus: LeaseStatus;
}

export interface MaintenanceRequest {
  requestId?: number;
  unitId: number;
  unitNumber?: string;
  propertyName?: string;
  tenantId: number;
  tenantName?: string;
  requestDate?: string;
  issueCategory: string;
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  resolutionNotes?: string | null;
}

export interface DashboardSummary {
  totalProperties: number;
  totalRentalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  activeLeases: number;
  totalTenants: number;
  openMaintenanceRequests: number;
}

export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string> | null;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthResponse {
  token: string;
  email: string;
  fullName?: string;
  role?: string;
}
