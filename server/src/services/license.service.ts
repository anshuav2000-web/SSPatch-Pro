import crypto from 'crypto';
import { db, hashKey, LicenseRecord, LicenseStatus, LicenseType } from '../db/store.js';
import { config } from '../config.js';

export interface CreateLicenseInput {
  customerName: string;
  customerEmail: string;
  licenseType: LicenseType;
  maxActivations?: number;
  durationDays?: number | null; // null for perpetual
  notes?: string;
  startsAt?: string;
  expiresAt?: string;
}

export class LicenseService {
  /**
   * Generates a cryptographically random, non-predictable license key in SSP-XXXX-XXXX-XXXX-XXXX format
   */
  static generateLicenseKey(): string {
    const charset = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excludes ambiguous chars like 0, 1, I, O
    const segment = (len: number) => {
      const bytes = crypto.randomBytes(len);
      let res = '';
      for (let i = 0; i < len; i++) {
        res += charset[bytes[i] % charset.length];
      }
      return res;
    };

    return `SSP-${segment(4)}-${segment(4)}-${segment(4)}-${segment(4)}`;
  }

  /**
   * Creates and stores a new license
   */
  static createLicense(input: CreateLicenseInput, ipAddress?: string): { license: LicenseRecord; rawKey: string } {
    const rawKey = this.generateLicenseKey();
    const keyHash = hashKey(rawKey);
    const last4 = rawKey.slice(-4);
    const now = new Date();

    let expiresAt: string | null = null;
    if (input.expiresAt) {
      expiresAt = new Date(input.expiresAt).toISOString();
    } else if (input.durationDays !== null && input.durationDays !== undefined) {
      expiresAt = new Date(now.getTime() + input.durationDays * 24 * 60 * 60 * 1000).toISOString();
    } else if (input.licenseType === 'TRIAL') {
      expiresAt = new Date(now.getTime() + config.defaultTrialDays * 24 * 60 * 60 * 1000).toISOString();
    } else if (input.licenseType === 'ANNUAL') {
      expiresAt = new Date(now.getTime() + config.defaultAnnualDays * 24 * 60 * 60 * 1000).toISOString();
    } else if (input.licenseType === 'MONTHLY') {
      expiresAt = new Date(now.getTime() + config.defaultMonthlyDays * 24 * 60 * 60 * 1000).toISOString();
    } else if (input.licenseType === 'PERPETUAL') {
      expiresAt = null;
    }

    let defaultMaxActivations = 2;
    if (input.licenseType === 'TRIAL') defaultMaxActivations = 1;
    if (input.licenseType === 'ENTERPRISE') defaultMaxActivations = 10;
    if (input.licenseType === 'STUDIO') defaultMaxActivations = 5;

    const license: LicenseRecord = {
      id: `lic-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      licenseKeyHash: keyHash,
      licenseKeyLast4: last4,
      _rawKey: rawKey,
      product: config.productId,
      licenseType: input.licenseType,
      status: 'ACTIVE',
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      maxActivations: input.maxActivations || defaultMaxActivations,
      activationCount: 0,
      startsAt: input.startsAt || now.toISOString(),
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      revokedAt: null,
      notes: input.notes || null,
    };

    db.saveLicense(license);

    db.logEvent({
      licenseId: license.id,
      activationId: null,
      event: 'LICENSE_CREATED',
      ip: ipAddress || null,
      metadata: {
        customer: license.customerName,
        email: license.customerEmail,
        type: license.licenseType,
        maxActivations: license.maxActivations,
      },
    });

    return { license, rawKey };
  }

  /**
   * Finds a license by its plaintext license key
   */
  static findByKey(key: string): LicenseRecord | undefined {
    const keyHash = hashKey(key);
    return db.getLicenseByKeyHash(keyHash);
  }

  /**
   * Checks if a license is currently valid for activation/use
   */
  static checkValidity(license: LicenseRecord): { valid: boolean; code?: string; message?: string } {
    if (license.status === 'REVOKED') {
      return { valid: false, code: 'LICENSE_REVOKED', message: 'License has been revoked by the administrator.' };
    }
    if (license.status === 'SUSPENDED') {
      return { valid: false, code: 'LICENSE_SUSPENDED', message: 'License is temporarily suspended.' };
    }
    if (license.status === 'INACTIVE') {
      return { valid: false, code: 'LICENSE_INACTIVE', message: 'License is inactive.' };
    }

    if (license.expiresAt) {
      const exp = new Date(license.expiresAt).getTime();
      if (Date.now() > exp) {
        // Mark as expired in DB
        license.status = 'EXPIRED';
        license.updatedAt = new Date().toISOString();
        db.saveLicense(license);
        return { valid: false, code: 'LICENSE_EXPIRED', message: `License expired on ${new Date(exp).toLocaleDateString()}` };
      }
    }

    return { valid: true };
  }

  /**
   * Revoke license
   */
  static revokeLicense(id: string, reason?: string, ip?: string): LicenseRecord | null {
    const lic = db.getLicenseById(id);
    if (!lic) return null;

    lic.status = 'REVOKED';
    lic.revokedAt = new Date().toISOString();
    lic.updatedAt = new Date().toISOString();
    db.saveLicense(lic);

    db.logEvent({
      licenseId: lic.id,
      activationId: null,
      event: 'LICENSE_REVOKED',
      ip: ip || null,
      metadata: { reason: reason || 'Admin revocation' },
    });

    return lic;
  }

  /**
   * Suspend or unsuspend license
   */
  static setStatus(id: string, status: LicenseStatus, ip?: string): LicenseRecord | null {
    const lic = db.getLicenseById(id);
    if (!lic) return null;

    const prev = lic.status;
    lic.status = status;
    lic.updatedAt = new Date().toISOString();
    db.saveLicense(lic);

    const eventType = status === 'SUSPENDED' ? 'LICENSE_SUSPENDED' : 'VALIDATION_SUCCESS';
    db.logEvent({
      licenseId: lic.id,
      activationId: null,
      event: eventType,
      ip: ip || null,
      metadata: { previousStatus: prev, newStatus: status },
    });

    return lic;
  }
}
