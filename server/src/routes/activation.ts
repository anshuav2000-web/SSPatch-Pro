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
 * Deprecated / Discontinued: Trial mode removed per policy
 */
activationRouter.post('/activate-trial', (_req: Request, res: Response) => {
  return res.status(400).json({
    success: false,
    code: 'TRIAL_DISCONTINUED',
    message: 'Trial mode has been discontinued. A valid commercial license key is required to activate SSPatch Pro.',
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
