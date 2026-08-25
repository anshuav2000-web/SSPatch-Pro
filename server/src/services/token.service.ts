import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { LicenseRecord, ActivationRecord } from '../db/store.js';

export interface TokenPayload {
  product: string;
  licenseId: string;
  activationId: string;
  deviceId: string;
  licenseType: string;
  customerName: string;
  customerEmail: string;
  issuedAt: string;
  expiresAt: string | null;
  version: string;
}

export class TokenService {
  /**
   * Generates a cryptographically signed license token for the grandMA3 console
   */
  static generateLicenseToken(license: LicenseRecord, activation: ActivationRecord): string {
    const payload: TokenPayload = {
      product: license.product,
      licenseId: license.id,
      activationId: activation.id,
      deviceId: activation.deviceId,
      licenseType: license.licenseType,
      customerName: license.customerName,
      customerEmail: license.customerEmail,
      issuedAt: new Date().toISOString(),
      expiresAt: license.expiresAt,
      version: activation.pluginVersion || config.currentPluginVersion,
    };

    // Calculate token expiration (if perpetual, set far future, otherwise exact expiration)
    const options: jwt.SignOptions = {
      algorithm: 'HS256',
    };

    if (license.expiresAt) {
      const expDate = new Date(license.expiresAt);
      const secondsUntilExp = Math.floor((expDate.getTime() - Date.now()) / 1000);
      if (secondsUntilExp > 0) {
        options.expiresIn = secondsUntilExp;
      } else {
        options.expiresIn = '1s'; // expired
      }
    } else {
      // Perpetual license valid for 10 years
      options.expiresIn = '3650d';
    }

    return jwt.sign(payload, config.jwtSecret, options);
  }

  /**
   * Verifies and decodes a license token
   */
  static verifyToken(token: string): { valid: boolean; payload?: TokenPayload; error?: string } {
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as TokenPayload;
      return { valid: true, payload: decoded };
    } catch (err: any) {
      return {
        valid: false,
        error: err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
      };
    }
  }
}
