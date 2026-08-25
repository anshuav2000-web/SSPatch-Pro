import { Router, Request, Response } from 'express';
import { db } from '../db/store.js';
import { LicenseService } from '../services/license.service.js';
import { ActivationService } from '../services/activation.service.js';

export const portalRouter = Router();

/**
 * POST /portal/lookup
 * Customer license lookup by license key or email
 */
portalRouter.post('/lookup', (req: Request, res: Response) => {
  const { query } = req.body;
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ success: false, message: 'License key or email is required.' });
  }

  const q = query.trim();

  // 1. Try finding by exact license key
  if (q.startsWith('SSP-')) {
    const lic = LicenseService.findByKey(q);
    if (lic) {
      const activations = db.listActivationsForLicense(lic.id);
      return res.json({
        success: true,
        license: {
          id: lic.id,
          product: lic.product,
          licenseType: lic.licenseType,
          status: lic.status,
          customerName: lic.customerName,
          customerEmail: lic.customerEmail,
          maxActivations: lic.maxActivations,
          activationCount: activations.filter((a) => a.status === 'ACTIVE').length,
          startsAt: lic.startsAt,
          expiresAt: lic.expiresAt,
          licenseKeyLast4: lic.licenseKeyLast4,
        },
        activations,
      });
    }
  }

  // 2. Try finding by email
  const all = db.listLicenses().filter((l) => l.customerEmail.toLowerCase() === q.toLowerCase());
  if (all.length > 0) {
    const lic = all[0];
    const activations = db.listActivationsForLicense(lic.id);
    return res.json({
      success: true,
      license: {
        id: lic.id,
        product: lic.product,
        licenseType: lic.licenseType,
        status: lic.status,
        customerName: lic.customerName,
        customerEmail: lic.customerEmail,
        maxActivations: lic.maxActivations,
        activationCount: activations.filter((a) => a.status === 'ACTIVE').length,
        startsAt: lic.startsAt,
        expiresAt: lic.expiresAt,
        licenseKeyLast4: lic.licenseKeyLast4,
      },
      activations,
    });
  }

  return res.status(404).json({
    success: false,
    message: 'No active license found matching this key or email.',
  });
});

/**
 * POST /portal/deactivate-device
 * Allows customer to release a device from their portal
 */
portalRouter.post('/deactivate-device', (req: Request, res: Response) => {
  const { licenseId, deviceId } = req.body;
  if (!licenseId || !deviceId) {
    return res.status(400).json({ success: false, message: 'License ID and device ID required.' });
  }

  const result = ActivationService.deactivate({
    deviceId,
    ipAddress: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
  });

  return res.json(result);
});
