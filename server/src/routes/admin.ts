import { Router, Request, Response } from 'express';
import { db, LicenseStatus, LicenseType } from '../db/store.js';
import { LicenseService } from '../services/license.service.js';
import { ActivationService } from '../services/activation.service.js';
import { adminAuthMiddleware } from '../middleware/auth.js';

export const adminRouter = Router();

// Secure admin router with authentication middleware
adminRouter.use(adminAuthMiddleware);

/**
 * GET /admin/stats
 * Dashboard summary statistics
 */
adminRouter.get('/stats', (req: Request, res: Response) => {
  const licenses = db.listLicenses();
  const activations = db.listAllActivations();

  let totalLicenses = licenses.length;
  let activeLicenses = 0;
  let expiredLicenses = 0;
  let revokedLicenses = 0;
  let suspendedLicenses = 0;
  let trialLicenses = 0;
  let perpetualLicenses = 0;

  licenses.forEach((lic) => {
    if (lic.status === 'ACTIVE') activeLicenses++;
    else if (lic.status === 'EXPIRED') expiredLicenses++;
    else if (lic.status === 'REVOKED') revokedLicenses++;
    else if (lic.status === 'SUSPENDED') suspendedLicenses++;

    if (lic.licenseType === 'TRIAL') trialLicenses++;
    if (lic.licenseType === 'PERPETUAL') perpetualLicenses++;
  });

  const activeDevices = activations.filter((a) => a.status === 'ACTIVE').length;

  return res.json({
    success: true,
    stats: {
      totalLicenses,
      activeLicenses,
      expiredLicenses,
      revokedLicenses,
      suspendedLicenses,
      trialLicenses,
      perpetualLicenses,
      activeDevices,
      totalActivations: activations.length,
      totalEvents: db.events.length,
    },
  });
});

/**
 * GET /admin/licenses
 * Lists all licenses with search and filtering
 */
adminRouter.get('/licenses', (req: Request, res: Response) => {
  const { search, status, type } = req.query;
  let list = db.listLicenses();

  if (status && status !== 'ALL') {
    list = list.filter((l) => l.status === status);
  }

  if (type && type !== 'ALL') {
    list = list.filter((l) => l.licenseType === type);
  }

  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    list = list.filter(
      (l) =>
        l.customerName.toLowerCase().includes(q) ||
        l.customerEmail.toLowerCase().includes(q) ||
        l.licenseKeyLast4.toLowerCase().includes(q) ||
        (l._rawKey && l._rawKey.toLowerCase().includes(q)) ||
        (l.notes && l.notes.toLowerCase().includes(q))
    );
  }

  return res.json({
    success: true,
    count: list.length,
    licenses: list,
  });
});

/**
 * POST /admin/licenses
 * Generates and creates a new commercial license
 */
adminRouter.post('/licenses', (req: Request, res: Response) => {
  const {
    customerName,
    customerEmail,
    licenseType,
    maxActivations,
    durationDays,
    notes,
    startsAt,
    expiresAt,
  } = req.body;

  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  if (!customerName || !customerEmail || !licenseType) {
    return res.status(400).json({
      success: false,
      message: 'Customer name, customer email, and license type are required.',
    });
  }

  const { license, rawKey } = LicenseService.createLicense(
    {
      customerName: String(customerName),
      customerEmail: String(customerEmail),
      licenseType: licenseType as LicenseType,
      maxActivations: maxActivations ? parseInt(String(maxActivations), 10) : undefined,
      durationDays: durationDays !== undefined ? (durationDays === null ? null : parseInt(String(durationDays), 10)) : undefined,
      notes: notes ? String(notes) : undefined,
      startsAt,
      expiresAt,
    },
    ip
  );

  return res.status(201).json({
    success: true,
    message: 'License successfully generated!',
    license,
    rawKey, // Returned at creation time for operator receipt / copying
  });
});

/**
 * GET /admin/licenses/:id
 * Retrieve license details + associated activations
 */
adminRouter.get('/licenses/:id', (req: Request, res: Response) => {
  const lic = db.getLicenseById(req.params.id);
  if (!lic) {
    return res.status(404).json({ success: false, message: 'License not found.' });
  }

  const activations = db.listActivationsForLicense(lic.id);
  const events = db.events.filter((e) => e.licenseId === lic.id).slice(0, 50);

  return res.json({
    success: true,
    license: lic,
    activations,
    events,
  });
});

/**
 * PATCH /admin/licenses/:id
 * Updates license fields (customer name, email, max activations, notes, expiry)
 */
adminRouter.patch('/licenses/:id', (req: Request, res: Response) => {
  const lic = db.getLicenseById(req.params.id);
  if (!lic) {
    return res.status(404).json({ success: false, message: 'License not found.' });
  }

  const { customerName, customerEmail, maxActivations, notes, expiresAt, status } = req.body;

  if (customerName) lic.customerName = String(customerName);
  if (customerEmail) lic.customerEmail = String(customerEmail);
  if (maxActivations !== undefined) lic.maxActivations = parseInt(String(maxActivations), 10);
  if (notes !== undefined) lic.notes = notes ? String(notes) : null;
  if (expiresAt !== undefined) lic.expiresAt = expiresAt ? new Date(expiresAt).toISOString() : null;
  if (status && ['ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED', 'SUSPENDED'].includes(status)) {
    lic.status = status as LicenseStatus;
  }

  lic.updatedAt = new Date().toISOString();
  db.saveLicense(lic);

  return res.json({
    success: true,
    message: 'License updated successfully.',
    license: lic,
  });
});

/**
 * POST /admin/licenses/:id/revoke
 * Revokes a license
 */
adminRouter.post('/licenses/:id/revoke', (req: Request, res: Response) => {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const lic = LicenseService.revokeLicense(req.params.id, req.body.reason, ip);

  if (!lic) {
    return res.status(404).json({ success: false, message: 'License not found.' });
  }

  return res.json({
    success: true,
    message: 'License revoked successfully.',
    license: lic,
  });
});

/**
 * POST /admin/licenses/:id/suspend
 * Suspends or activates a license
 */
adminRouter.post('/licenses/:id/suspend', (req: Request, res: Response) => {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const newStatus = req.body.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
  const lic = LicenseService.setStatus(req.params.id, newStatus, ip);

  if (!lic) {
    return res.status(404).json({ success: false, message: 'License not found.' });
  }

  return res.json({
    success: true,
    message: `License status changed to ${newStatus}.`,
    license: lic,
  });
});

/**
 * POST /admin/licenses/:id/reset-device
 * Resets all device activations for a license
 */
adminRouter.post('/licenses/:id/reset-device', (req: Request, res: Response) => {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const result = ActivationService.resetAllDevices(req.params.id, ip);

  if (!result.success) {
    return res.status(404).json({ success: false, message: 'License not found.' });
  }

  const updatedLic = db.getLicenseById(req.params.id);

  return res.json({
    success: true,
    message: `Reset ${result.resetCount} activated device(s). All slots are now available.`,
    license: updatedLic,
  });
});

/**
 * GET /admin/licenses/:id/activations
 */
adminRouter.get('/licenses/:id/activations', (req: Request, res: Response) => {
  const activations = db.listActivationsForLicense(req.params.id);
  return res.json({ success: true, activations });
});

/**
 * GET /admin/activations
 * Lists all activations
 */
adminRouter.get('/activations', (req: Request, res: Response) => {
  const activations = db.listAllActivations();
  return res.json({ success: true, count: activations.length, activations });
});

/**
 * GET /admin/events
 * Lists system audit logs
 */
adminRouter.get('/events', (req: Request, res: Response) => {
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 100;
  const events = db.listEvents(limit);
  return res.json({ success: true, count: events.length, events });
});
