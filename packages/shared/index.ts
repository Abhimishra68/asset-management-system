export enum Role {
  Employee = 'Employee',
  DepartmentHead = 'DepartmentHead',
  AssetManager = 'AssetManager',
  Admin = 'Admin',
}

export enum Status {
  Active = 'Active',
  Inactive = 'Inactive',
}

export enum AssetStatus {
  Available = 'Available',
  Allocated = 'Allocated',
  Reserved = 'Reserved',
  UnderMaintenance = 'UnderMaintenance',
  Lost = 'Lost',
  Retired = 'Retired',
  Disposed = 'Disposed',
}

export enum AllocationStatus {
  Active = 'Active',
  Returned = 'Returned',
  Overdue = 'Overdue',
}

export enum TransferStatus {
  Requested = 'Requested',
  Approved = 'Approved',
  Rejected = 'Rejected',
  Completed = 'Completed',
}

export enum BookingStatus {
  Upcoming = 'Upcoming',
  Ongoing = 'Ongoing',
  Completed = 'Completed',
  Cancelled = 'Cancelled',
}

export enum MaintenanceStatus {
  Pending = 'Pending',
  Approved = 'Approved',
  Rejected = 'Rejected',
  TechnicianAssigned = 'TechnicianAssigned',
  InProgress = 'InProgress',
  Resolved = 'Resolved',
}

export enum AuditCycleStatus {
  Open = 'Open',
  Closed = 'Closed',
}

export enum AuditResult {
  Verified = 'Verified',
  Missing = 'Missing',
  Damaged = 'Damaged',
}

// DTO Interfaces
export interface CreateAssetDto {
  name: string;
  categoryId: string;
  serialNumber?: string;
  acquisitionDate?: string; // ISO string
  acquisitionCost?: number;
  condition?: string;
  location?: string;
  photoUrls?: string[];
  documentUrls?: string[];
  isBookable?: boolean;
  customFields?: Record<string, any>;
}

export interface UpdateAssetDto {
  name?: string;
  serialNumber?: string;
  acquisitionDate?: string;
  acquisitionCost?: number;
  condition?: string;
  location?: string;
  photoUrls?: string[];
  documentUrls?: string[];
  isBookable?: boolean;
  status?: AssetStatus;
}

export interface AllocateAssetDto {
  holderType: 'Employee' | 'Department';
  holderId: string;
  expectedReturnDate?: string; // ISO string
}

export interface ReturnAssetDto {
  conditionCheckinNotes?: string;
}

export interface CreateTransferRequestDto {
  toHolderId: string;
}

export interface HandleTransferRequestDto {
  status: 'Approved' | 'Rejected';
}

/**
 * Utility helper to validate if an email format is valid.
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
