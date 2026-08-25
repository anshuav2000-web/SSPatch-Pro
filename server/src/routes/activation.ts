import { Router, Request, Response } from 'express';
import { ActivationService } from '../services/activation.service.js';
import { LicenseService } from '../services/license.service.js';
import { rateLimitMiddleware } from '../middleware/rateLimit.js';

export const activationRouter = Router();

// Apply rate limiting on activation endpoints
activationRouter.use(rateLimitMiddleware);

/**
 * POST /activate
 * Main activation endpoint for grandMA3 console
 */
activationRouter.post('/activate', (req: Request, res: Response) => {
  const { licenseKey, deviceId, deviceName, pluginVersion, grandMA3Version } = req.body;
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  if (!licenseKey) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_PARAMETERS',
      message: 'License key is required.',
    });
  }

  const result = ActivationService.activate({
    licenseKey: String(licenseKey).trim(),
    deviceId: String(deviceId || 'GMA3-CONSOLE-DEFAULT').trim(),
    deviceName: deviceName ? String(deviceName).trim() : 'grandMA3 Console',
    pluginVersion: pluginVersion ? String(pluginVersion).trim() : '1.0.0',
    grandMA3Version: grandMA3Version ? String(grandMA3Version).trim() : '2.3.2.0',
    ipAddress,
  });

  if (!result.success) {
    const statusCode = result.code === 'INVALID_LICENSE' ? 404 : 400;
    return res.status(statusCode).json(result);
  }

  return res.json(result);
});

/**
 * POST /activate-trial
 * Generates and immediately activates a 7-day trial for grandMA3
 */
activationRouter.post('/activate-trial', (req: Request, res: Response) => {
  const { deviceId, deviceName, pluginVersion, grandMA3Version } = req.body;
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  const devId = String(deviceId || 'GMA3-CONSOLE-TRIAL').trim();

  // Create trial license
  const { license, rawKey } = LicenseService.createLicense(
    {
      customerName: 'Trial User',
      customerEmail: `trial-${Date.now()}@sspatchpro.local`,
      licenseType: 'TRIAL',
      maxActivations: 1,
      durationDays: 7,
      notes: `Automated 7-day trial for device ${devId}`,
    },
    ipAddress
  );

  // Activate device
  const result = ActivationService.activate({
    licenseKey: rawKey,
    deviceId: devId,
    deviceName: deviceName || 'grandMA3 Console',
    pluginVersion: pluginVersion || '1.0.0',
    grandMA3Version: grandMA3Version || '2.3.2.0',
    ipAddress,
  });

  return res.json({
    ...result,
    licenseKey: rawKey,
  });
});

/**
 * POST /validate
 * Periodic online validation of signed token from console
 */
activationRouter.post('/validate', (req: Request, res: Response) => {
  const { licenseToken, deviceId, pluginVersion } = req.body;
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  const result = ActivationService.validate({
    licenseToken: String(licenseToken || ''),
    deviceId: String(deviceId || ''),
    pluginVersion: pluginVersion ? String(pluginVersion) : undefined,
    ipAddress,
  });

  if (!result.valid) {
    return res.status(401).json(result);
  }

  return res.json(result);
});

/**
 * POST /deactivate
 * Releases device activation slot
 */
activationRouter.post('/deactivate', (req: Request, res: Response) => {
  const { licenseToken, licenseKey, deviceId } = req.body;
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  const result = ActivationService.deactivate({
    licenseToken,
    licenseKey,
    deviceId: String(deviceId || ''),
    ipAddress,
  });

  return res.json(result);
});
