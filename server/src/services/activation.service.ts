import { db, ActivationRecord, LicenseRecord } from '../db/store.js';
import { TokenService } from './token.service.js';
import { LicenseService } from './license.service.js';

export interface ActivateRequest {
  licenseKey: string;
  deviceId: string;
  deviceName?: string;
  pluginVersion?: string;
  grandMA3Version?: string;
  ipAddress?: string;
}

export interface ValidateRequest {
  licenseToken: string;
  deviceId: string;
  pluginVersion?: string;
  ipAddress?: string;
}

export interface DeactivateRequest {
  licenseToken?: string;
  licenseKey?: string;
  deviceId: string;
  ipAddress?: string;
}

export class ActivationService {
  /**
   * Activates a license on a grandMA3 device/console
   */
  static activate(req: ActivateRequest): {
    success: boolean;
    code?: string;
    message: string;
    token?: string;
    licenseToken?: string;
    status?: string;
    licenseType?: string;
    expiresAt?: string | null;
    activationId?: string;
    customerName?: string;
  } {
    if (!req.licenseKey || !req.deviceId) {
      return {
        success: false,
        code: 'INVALID_PARAMETERS',
        message: 'License key and device ID are required.',
      };
    }

    const license = LicenseService.findByKey(req.licenseKey);
    if (!license) {
      db.logEvent({
        licenseId: null,
        activationId: null,
        event: 'ACTIVATION_FAILED',
        ip: req.ipAddress || null,
        metadata: { reason: 'Key not found', keyLast4: req.licenseKey.slice(-4), deviceId: req.deviceId },
      });

      return {
        success: false,
        code: 'INVALID_LICENSE',
        message: 'The provided license key was not found or is invalid.',
      };
    }

    // Check validity (revoked, suspended, expired)
    const validity = LicenseService.checkValidity(license);
    if (!validity.valid) {
      db.logEvent({
        licenseId: license.id,
        activationId: null,
        event: 'ACTIVATION_FAILED',
        ip: req.ipAddress || null,
        metadata: { reason: validity.code, deviceId: req.deviceId },
      });

      return {
        success: false,
        code: validity.code,
        message: validity.message || 'License is not valid for activation.',
      };
    }

    // Check existing activation for this specific device
    let existingActivation = db.getActivation(license.id, req.deviceId);

    if (existingActivation) {
      // Re-activate existing slot
      existingActivation.lastSeenAt = new Date().toISOString();
      existingActivation.deviceName = req.deviceName || existingActivation.deviceName;
      existingActivation.pluginVersion = req.pluginVersion || existingActivation.pluginVersion;
      existingActivation.grandmaVersion = req.grandMA3Version || existingActivation.grandmaVersion;
      existingActivation.ipAddress = req.ipAddress || existingActivation.ipAddress;
      db.saveActivation(existingActivation);

      const token = TokenService.generateLicenseToken(license, existingActivation);

      db.logEvent({
        licenseId: license.id,
        activationId: existingActivation.id,
        event: 'ACTIVATION_SUCCESS',
        ip: req.ipAddress || null,
        metadata: { type: 'RE_ACTIVATION', deviceId: req.deviceId },
      });

      return {
        success: true,
        status: license.status,
        licenseType: license.licenseType,
        expiresAt: license.expiresAt,
        token,
        licenseToken: token,
        activationId: existingActivation.id,
        customerName: license.customerName,
        message: 'Device activation confirmed.',
      };
    }

    // New device: Check maximum activation limit
    const activeActivations = db
      .listActivationsForLicense(license.id)
      .filter((a) => a.status === 'ACTIVE');

    if (activeActivations.length >= license.maxActivations) {
      db.logEvent({
        licenseId: license.id,
        activationId: null,
        event: 'ACTIVATION_FAILED',
        ip: req.ipAddress || null,
        metadata: {
          reason: 'ACTIVATION_LIMIT_REACHED',
          current: activeActivations.length,
          max: license.maxActivations,
          deviceId: req.deviceId,
        },
      });

      return {
        success: false,
        code: 'ACTIVATION_LIMIT_REACHED',
        message: `Activation limit reached (${activeActivations.length}/${license.maxActivations} devices). Please deactivate another device from your Customer Portal.`,
      };
    }

    // Create new activation
    const activationId = `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newActivation: ActivationRecord = {
      id: activationId,
      licenseId: license.id,
      deviceId: req.deviceId,
      deviceName: req.deviceName || 'grandMA3 Console',
      grandmaVersion: req.grandMA3Version || '2.3.2.0',
      pluginVersion: req.pluginVersion || '1.0.0',
      activatedAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString(),
      deactivatedAt: null,
      status: 'ACTIVE',
      ipAddress: req.ipAddress || null,
      metadata: {},
    };

    db.saveActivation(newActivation);

    // Update license activation count
    license.activationCount = activeActivations.length + 1;
    license.updatedAt = new Date().toISOString();
    db.saveLicense(license);

    const token = TokenService.generateLicenseToken(license, newActivation);

    db.logEvent({
      licenseId: license.id,
      activationId: newActivation.id,
      event: 'ACTIVATION_SUCCESS',
      ip: req.ipAddress || null,
      metadata: {
        deviceId: req.deviceId,
        deviceName: newActivation.deviceName,
        pluginVersion: newActivation.pluginVersion,
        slot: `${license.activationCount}/${license.maxActivations}`,
      },
    });

    return {
      success: true,
      status: license.status,
      licenseType: license.licenseType,
      expiresAt: license.expiresAt,
      token,
      licenseToken: token,
      activationId: newActivation.id,
      customerName: license.customerName,
      message: 'Console successfully activated!',
    };
  }

  /**
   * Validates a license token presented by a grandMA3 device
   */
  static validate(req: ValidateRequest): {
    valid: boolean;
    status?: string;
    expiresAt?: string | null;
    licenseType?: string;
    code?: string;
    message?: string;
  } {
    if (!req.licenseToken) {
      return { valid: false, code: 'TOKEN_REQUIRED', message: 'License token is required.' };
    }

    // 1. Verify token cryptographic signature
    const tokenResult = TokenService.verifyToken(req.licenseToken);
    if (!tokenResult.valid || !tokenResult.payload) {
      db.logEvent({
        licenseId: null,
        activationId: null,
        event: 'VALIDATION_FAILED',
        ip: req.ipAddress || null,
        metadata: { reason: tokenResult.error || 'INVALID_SIGNATURE', deviceId: req.deviceId },
      });

      return {
        valid: false,
        code: tokenResult.error || 'TOKEN_INVALID',
        message: 'License token signature is invalid or tampered.',
      };
    }

    const payload = tokenResult.payload;

    // 2. Fetch license from DB
    const license = db.getLicenseById(payload.licenseId);
    if (!license) {
      return { valid: false, code: 'LICENSE_NOT_FOUND', message: 'Associated license no longer exists.' };
    }

    // 3. Check license state
    const validity = LicenseService.checkValidity(license);
    if (!validity.valid) {
      db.logEvent({
        licenseId: license.id,
        activationId: payload.activationId,
        event: 'VALIDATION_FAILED',
        ip: req.ipAddress || null,
        metadata: { reason: validity.code, deviceId: req.deviceId },
      });

      return {
        valid: false,
        code: validity.code,
        message: validity.message || 'License is no longer valid.',
      };
    }

    // 4. Device Binding Check
    if (req.deviceId && payload.deviceId && req.deviceId !== payload.deviceId) {
      return {
        valid: false,
        code: 'DEVICE_MISMATCH',
        message: 'Token device ID does not match current machine.',
      };
    }

    // 5. Update last seen on activation
    const activation = db.getActivationById(payload.activationId);
    if (activation) {
      activation.lastSeenAt = new Date().toISOString();
      if (req.ipAddress) activation.ipAddress = req.ipAddress;
      db.saveActivation(activation);
    }

    db.logEvent({
      licenseId: license.id,
      activationId: payload.activationId,
      event: 'VALIDATION_SUCCESS',
      ip: req.ipAddress || null,
      metadata: { deviceId: req.deviceId, type: license.licenseType },
    });

    return {
      valid: true,
      status: license.status,
      expiresAt: license.expiresAt,
      licenseType: license.licenseType,
      message: 'License validation successful.',
    };
  }

  /**
   * Deactivates a device, releasing an activation slot
   */
  static deactivate(req: DeactivateRequest): { success: boolean; message: string } {
    let licenseId: string | null = null;
    let activation: ActivationRecord | undefined = undefined;

    if (req.licenseToken) {
      const decoded = TokenService.verifyToken(req.licenseToken);
      if (decoded.payload) {
        licenseId = decoded.payload.licenseId;
        activation = db.getActivationById(decoded.payload.activationId);
      }
    }

    if (!activation && licenseId && req.deviceId) {
      activation = db.getActivation(licenseId, req.deviceId);
    }

    if (!activation && req.licenseKey && req.deviceId) {
      const lic = LicenseService.findByKey(req.licenseKey);
      if (lic) {
        licenseId = lic.id;
        activation = db.getActivation(lic.id, req.deviceId);
      }
    }

    if (!activation && req.deviceId) {
      const all = db.listAllActivations();
      const found = all.find((a) => a.deviceId === req.deviceId && a.status === 'ACTIVE');
      if (found) {
        activation = found;
        licenseId = found.licenseId;
      }
    }

    if (activation) {
      activation.status = 'DEACTIVATED';
      activation.deactivatedAt = new Date().toISOString();
      db.saveActivation(activation);

      if (licenseId) {
        const lic = db.getLicenseById(licenseId);
        if (lic) {
          const activeCount = db
            .listActivationsForLicense(lic.id)
            .filter((a) => a.status === 'ACTIVE').length;
          lic.activationCount = activeCount;
          lic.updatedAt = new Date().toISOString();
          db.saveLicense(lic);
        }
      }

      db.logEvent({
        licenseId: licenseId || activation.licenseId,
        activationId: activation.id,
        event: 'DEACTIVATED',
        ip: req.ipAddress || null,
        metadata: { deviceId: req.deviceId },
      });

      return { success: true, message: 'Device successfully deactivated. Slot released.' };
    }

    return { success: true, message: 'Device deactivation processed.' };
  }

  /**
   * Resets all devices for a license (Admin feature)
   */
  static resetAllDevices(licenseId: string, ip?: string): { success: boolean; resetCount: number } {
    const lic = db.getLicenseById(licenseId);
    if (!lic) return { success: false, resetCount: 0 };

    const acts = db.listActivationsForLicense(licenseId);
    let count = 0;
    acts.forEach((a) => {
      if (a.status === 'ACTIVE') {
        a.status = 'DEACTIVATED';
        a.deactivatedAt = new Date().toISOString();
        db.saveActivation(a);
        count++;
      }
    });

    lic.activationCount = 0;
    lic.updatedAt = new Date().toISOString();
    db.saveLicense(lic);

    db.logEvent({
      licenseId,
      activationId: null,
      event: 'DEVICE_RESET',
      ip: ip || null,
      metadata: { devicesReset: count },
    });

    return { success: true, resetCount: count };
  }
}
