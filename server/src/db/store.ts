import crypto from 'crypto';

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

export interface LicenseRecord {
  id: string;
  licenseKeyHash: string;
  licenseKeyLast4: string;
  // For development display / initial generation receipt only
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

export interface ActivationRecord {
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

export interface LicenseEventRecord {
  id: string;
  licenseId: string | null;
  activationId: string | null;
  event: EventType;
  timestamp: string;
  ip: string | null;
  metadata: Record<string, any> | null;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
  createdAt: string;
}

export function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key.trim().toUpperCase()).digest('hex');
}

// In-Memory Database Store with initial seed data
class DatabaseStore {
  public licenses: Map<string, LicenseRecord> = new Map();
  public activations: Map<string, ActivationRecord> = new Map();
  public events: LicenseEventRecord[] = [];
  public adminUsers: Map<string, AdminUserRecord> = new Map();

  constructor() {
    this.seedInitialData();
  }

  private seedInitialData() {
    // 1. Seed Demo Admin User
    const adminId = 'admin-user-001';
    this.adminUsers.set(adminId, {
      id: adminId,
      email: 'admin@sspatchpro.com',
      passwordHash: crypto.createHash('sha256').update('AdminPass2026!').digest('hex'),
      name: 'System Administrator',
      role: 'SUPER_ADMIN',
      createdAt: new Date().toISOString(),
    });

    // 2. Seed Test Licenses
    const testKeys = [
      {
        key: 'SSP-7K4P-X92M-8QZT-4R7N',
        name: 'Sarah Connor',
        email: 'sarah@skynet-lighting.com',
        type: 'ANNUAL' as LicenseType,
        max: 3,
        days: 365,
        notes: 'Production Tour License - European Arena Rig',
      },
      {
        key: 'SSP-PERP-MA3P-9921-PRO1',
        name: 'Marcus Vance',
        email: 'marcus.vance@lxproductions.co.uk',
        type: 'PERPETUAL' as LicenseType,
        max: 5,
        days: null,
        notes: 'Enterprise Studio Master Key',
      },
      {
        key: 'SSP-TRIL-DEMO-2026-LIVE',
        name: 'Alex Rivera',
        email: 'alex.r@festivalstage.de',
        type: 'TRIAL' as LicenseType,
        max: 1,
        days: 7,
        notes: '7-Day Live Festival Trial',
      },
      {
        key: 'SSP-EXPR-PAST-1002-OLD1',
        name: 'Old Touring Rig',
        email: 'tour@legacyevents.com',
        type: 'MONTHLY' as LicenseType,
        max: 2,
        days: -10, // already expired
        notes: 'Expired 10 days ago for testing',
      },
      {
        key: 'SSP-REVK-BLCK-9900-VOID',
        name: 'Compromised Venue',
        email: 'breached@darkvenue.org',
        type: 'ANNUAL' as LicenseType,
        max: 2,
        days: 120,
        notes: 'Revoked due to security violation',
      },
    ];

    const now = new Date();

    testKeys.forEach((k, idx) => {
      const id = `lic-${1000 + idx}`;
      const expiresAt =
        k.days === null
          ? null
          : new Date(now.getTime() + k.days * 24 * 60 * 60 * 1000).toISOString();

      let status: LicenseStatus = 'ACTIVE';
      let revokedAt: string | null = null;

      if (k.key.includes('EXPR')) {
        status = 'EXPIRED';
      } else if (k.key.includes('REVK')) {
        status = 'REVOKED';
        revokedAt = new Date(now.getTime() - 2 * 24 * 3600 * 1000).toISOString();
      }

      const lic: LicenseRecord = {
        id,
        licenseKeyHash: hashKey(k.key),
        licenseKeyLast4: k.key.slice(-4),
        _rawKey: k.key,
        product: 'SSPATCH_PRO',
        licenseType: k.type,
        status,
        customerName: k.name,
        customerEmail: k.email,
        maxActivations: k.max,
        activationCount: 0,
        startsAt: new Date(now.getTime() - 14 * 24 * 3600 * 1000).toISOString(),
        expiresAt,
        createdAt: new Date(now.getTime() - 14 * 24 * 3600 * 1000).toISOString(),
        updatedAt: now.toISOString(),
        revokedAt,
        notes: k.notes,
      };

      this.licenses.set(id, lic);

      // Seed activation for the first key
      if (idx === 0) {
        const actId = 'act-1001';
        lic.activationCount = 1;
        this.activations.set(actId, {
          id: actId,
          licenseId: id,
          deviceId: 'GMA3-CONSOLE-FULLSIZE-SN4892',
          deviceName: 'FOH grandMA3 Fullsize',
          grandmaVersion: '2.3.2.0',
          pluginVersion: '1.0.0',
          activatedAt: new Date(now.getTime() - 5 * 24 * 3600 * 1000).toISOString(),
          lastSeenAt: now.toISOString(),
          deactivatedAt: null,
          status: 'ACTIVE',
          ipAddress: '192.168.1.105',
          metadata: { os: 'Linux Embedded', resolution: '1920x1080' },
        });

        this.events.push({
          id: `evt-${Date.now()}-1`,
          licenseId: id,
          activationId: actId,
          event: 'ACTIVATION_SUCCESS',
          timestamp: new Date(now.getTime() - 5 * 24 * 3600 * 1000).toISOString(),
          ip: '192.168.1.105',
          metadata: { device: 'FOH grandMA3 Fullsize' },
        });
      }

      this.events.push({
        id: `evt-${Date.now()}-${idx + 10}`,
        licenseId: id,
        activationId: null,
        event: 'LICENSE_CREATED',
        timestamp: lic.createdAt,
        ip: '127.0.0.1',
        metadata: { createdBy: 'SYSTEM_SEED', type: lic.licenseType },
      });
    });
  }

  // License Queries
  getLicenseById(id: string): LicenseRecord | undefined {
    return this.licenses.get(id);
  }

  getLicenseByKeyHash(hash: string): LicenseRecord | undefined {
    for (const lic of this.licenses.values()) {
      if (lic.licenseKeyHash === hash) {
        return lic;
      }
    }
    return undefined;
  }

  listLicenses(): LicenseRecord[] {
    return Array.from(this.licenses.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  saveLicense(license: LicenseRecord): LicenseRecord {
    this.licenses.set(license.id, license);
    return license;
  }

  // Activation Queries
  getActivation(licenseId: string, deviceId: string): ActivationRecord | undefined {
    for (const act of this.activations.values()) {
      if (act.licenseId === licenseId && act.deviceId === deviceId && act.status === 'ACTIVE') {
        return act;
      }
    }
    return undefined;
  }

  getActivationById(id: string): ActivationRecord | undefined {
    return this.activations.get(id);
  }

  listActivationsForLicense(licenseId: string): ActivationRecord[] {
    return Array.from(this.activations.values()).filter((a) => a.licenseId === licenseId);
  }

  listAllActivations(): ActivationRecord[] {
    return Array.from(this.activations.values()).sort(
      (a, b) => new Date(b.activatedAt).getTime() - new Date(a.activatedAt).getTime()
    );
  }

  saveActivation(activation: ActivationRecord): ActivationRecord {
    this.activations.set(activation.id, activation);
    return activation;
  }

  // Audit Events
  logEvent(event: Omit<LicenseEventRecord, 'id' | 'timestamp'>): LicenseEventRecord {
    const record: LicenseEventRecord = {
      ...event,
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    this.events.unshift(record); // newest first
    return record;
  }

  listEvents(limit = 100): LicenseEventRecord[] {
    return this.events.slice(0, limit);
  }
}

export const db = new DatabaseStore();
