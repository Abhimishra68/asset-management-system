export const Role = {
  Employee: 'Employee',
  DepartmentHead: 'DepartmentHead',
  AssetManager: 'AssetManager',
  Admin: 'Admin',
} as const;
export type Role = typeof Role[keyof typeof Role];

export const Status = {
  Active: 'Active',
  Inactive: 'Inactive',
} as const;
export type Status = typeof Status[keyof typeof Status];

export const AssetStatus = {
  Available: 'Available',
  Allocated: 'Allocated',
  Reserved: 'Reserved',
  UnderMaintenance: 'UnderMaintenance',
  Lost: 'Lost',
  Retired: 'Retired',
  Disposed: 'Disposed',
} as const;
export type AssetStatus = typeof AssetStatus[keyof typeof AssetStatus];

export const AllocationStatus = {
  Active: 'Active',
  Returned: 'Returned',
  Overdue: 'Overdue',
} as const;
export type AllocationStatus = typeof AllocationStatus[keyof typeof AllocationStatus];

export const TransferStatus = {
  Requested: 'Requested',
  Approved: 'Approved',
  Rejected: 'Rejected',
  Completed: 'Completed',
} as const;
export type TransferStatus = typeof TransferStatus[keyof typeof TransferStatus];

export const BookingStatus = {
  Upcoming: 'Upcoming',
  Ongoing: 'Ongoing',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
} as const;
export type BookingStatus = typeof BookingStatus[keyof typeof BookingStatus];

export const MaintenanceStatus = {
  Pending: 'Pending',
  Approved: 'Approved',
  Rejected: 'Rejected',
  TechnicianAssigned: 'TechnicianAssigned',
  InProgress: 'InProgress',
  Resolved: 'Resolved',
} as const;
export type MaintenanceStatus = typeof MaintenanceStatus[keyof typeof MaintenanceStatus];

export const AuditCycleStatus = {
  Open: 'Open',
  Closed: 'Closed',
} as const;
export type AuditCycleStatus = typeof AuditCycleStatus[keyof typeof AuditCycleStatus];

export const AuditResult = {
  Verified: 'Verified',
  Missing: 'Missing',
  Damaged: 'Damaged',
} as const;
export type AuditResult = typeof AuditResult[keyof typeof AuditResult];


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
