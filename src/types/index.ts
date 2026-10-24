export type LicenseType = 'TRIAL' | 'MONTHLY' | 'ANNUAL' | 'PERPETUAL' | 'STUDIO' | 'ENTERPRISE';
export type LicenseStatus = 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED';

export type EventType =
  | 'LICENSE_CREATED'
  | 'ACTIVATION_SUCCESS'
  | 'ACTIVATION_FAILED'
  | 'VALIDATION_SUCCESS'
  | 'VALIDATION_FAILED'
  | 'DEACTIVATED'
  | 'LICENSE_REVOKED'
  | 'LICENSE_SUSPENDED'
  | 'DEVICE_RESET';

export interface License {
  id: string;
  licenseKeyHash: string;
  licenseKeyLast4: string;
  _rawKey?: string;
  product: string;
  licenseType: LicenseType;
  status: LicenseStatus;
  customerName: string;
  customerEmail: string;
  maxActivations: number;
  activationCount: number;
  startsAt: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  revokedAt: string | null;
  notes: string | null;
}

export interface Activation {
  id: string;
  licenseId: string;
  deviceId: string;
  deviceName: string | null;
  grandmaVersion: string | null;
  pluginVersion: string | null;
  activatedAt: string;
  lastSeenAt: string;
  deactivatedAt: string | null;
  status: 'ACTIVE' | 'DEACTIVATED';
  ipAddress: string | null;
  metadata: Record<string, any> | null;
}

export interface LicenseEvent {
  id: string;
  licenseId: string | null;
  activationId: string | null;
  event: EventType;
  timestamp: string;
  ip: string | null;
  metadata: Record<string, any> | null;
}

export interface DashboardStats {
  totalLicenses: number;
  activeLicenses: number;
  expiredLicenses: number;
  revokedLicenses: number;
  suspendedLicenses: number;
  trialLicenses: number;
  perpetualLicenses: number;
  activeDevices: number;
  totalActivations: number;
  totalEvents: number;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  inrPrice?: number;
  currency: string;
  billing: string;
  duration: string;
  maxActivations: number;
  licenseType: LicenseType;
  popular?: boolean;
  badge?: string;
  description: string;
  features: string[];
  updatedAt?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  company?: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  lastLoginAt: string;
  licensesCount: number;
  activeLicensesCount: number;
  licenses: License[];
}

export interface PluginFileMeta {
  fileName: string;
  label: string;
  mime: string;
  exists: boolean;
  size: number;
  sizeKb: string;
  lineCount: number;
  sha256: string;
  modifiedAt: string | null;
}

export interface PluginFileDetail extends PluginFileMeta {
  content: string;
}
