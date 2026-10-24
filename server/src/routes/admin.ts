import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { db, LicenseStatus, LicenseType, PlanRecord, UserRecord, generateSalt, hashPassword } from '../db/store.js';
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

// =========================================================================
// 1. USER MANAGEMENT ENDPOINTS
// =========================================================================

/**
 * GET /admin/users
 * Returns all registered users with their license counts and details
 */
adminRouter.get('/users', (req: Request, res: Response) => {
  const users = db.listUsers().map((u) => {
    const licenses = db.listLicenses().filter((l) => l.customerEmail.toLowerCase() === u.email.toLowerCase());
    const activeLicenses = licenses.filter((l) => l.status === 'ACTIVE').length;
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      company: u.company,
      role: u.role,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
      licensesCount: licenses.length,
      activeLicensesCount: activeLicenses,
      licenses,
    };
  });

  return res.json({ success: true, users, count: users.length });
});

/**
 * POST /admin/users
 * Create a new user account directly from Admin Dashboard
 */
adminRouter.post('/users', (req: Request, res: Response) => {
  const { email, password, name, company, role = 'USER' } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ success: false, message: 'Email, password, and name are required.' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const existing = db.getUserByEmail(cleanEmail);
  if (existing) {
    return res.status(409).json({ success: false, message: 'User with this email already exists.' });
  }

  const salt = generateSalt();
  const passwordHash = hashPassword(String(password), salt);
  const now = new Date().toISOString();

  const user: UserRecord = {
    id: `usr-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    email: cleanEmail,
    passwordHash,
    salt,
    name: String(name).trim(),
    company: company ? String(company).trim() : undefined,
    role: role === 'ADMIN' ? 'ADMIN' : 'USER',
    createdAt: now,
    lastLoginAt: now,
  };

  db.saveUser(user);

  db.logEvent({
    licenseId: null,
    activationId: null,
    event: 'LICENSE_CREATED',
    ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
    metadata: { type: 'ADMIN_CREATED_USER', email: user.email, role: user.role },
  });

  return res.status(201).json({
    success: true,
    message: 'User created successfully.',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      company: user.company,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

/**
 * PATCH /admin/users/:id
 * Edit user fields (name, email, company, role, password)
 */
adminRouter.patch('/users/:id', (req: Request, res: Response) => {
  const user = db.getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const { name, email, company, role, password } = req.body;

  if (name) user.name = String(name).trim();
  if (email) user.email = String(email).trim().toLowerCase();
  if (company !== undefined) user.company = company ? String(company).trim() : undefined;
  if (role && ['USER', 'ADMIN'].includes(role)) user.role = role as 'USER' | 'ADMIN';
  if (password && String(password).length >= 6) {
    user.salt = generateSalt();
    user.passwordHash = hashPassword(String(password), user.salt);
  }

  db.saveUser(user);

  return res.json({
    success: true,
    message: 'User updated successfully.',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      company: user.company,
      role: user.role,
    },
  });
});

/**
 * DELETE /admin/users/:id
 * Removes a user account
 */
adminRouter.delete('/users/:id', (req: Request, res: Response) => {
  const user = db.getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  db.deleteUser(user.id);
  return res.json({ success: true, message: `User ${user.email} deleted.` });
});

/**
 * POST /admin/users/:id/grant-license
 * Issues and assigns a license directly to a user
 */
adminRouter.post('/users/:id/grant-license', (req: Request, res: Response) => {
  const user = db.getUserById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const { licenseType = 'PERPETUAL', maxActivations = 3, durationDays = null, notes } = req.body;
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  const { license, rawKey } = LicenseService.createLicense(
    {
      customerName: user.name,
      customerEmail: user.email,
      licenseType: licenseType as LicenseType,
      maxActivations: parseInt(String(maxActivations), 10) || 3,
      durationDays: durationDays !== null ? parseInt(String(durationDays), 10) : null,
      notes: notes || `Directly granted by Administrator to ${user.name}`,
    },
    ip
  );

  return res.status(201).json({
    success: true,
    message: `License granted to ${user.name} (${user.email})!`,
    rawKey,
    license,
  });
});

// =========================================================================
// 2. PRICING & PLANS MANAGEMENT ENDPOINTS
// =========================================================================

/**
 * GET /admin/plans
 * List all commercial plans
 */
adminRouter.get('/plans', (req: Request, res: Response) => {
  return res.json({ success: true, plans: db.listPlans() });
});

/**
 * POST /admin/plans
 * Create a new commercial plan
 */
adminRouter.post('/plans', (req: Request, res: Response) => {
  const {
    id,
    name,
    price,
    inrPrice,
    currency = 'USD',
    billing = 'per year',
    duration = '1 Year',
    maxActivations = 1,
    licenseType = 'ANNUAL',
    popular = false,
    badge,
    description,
    features = [],
  } = req.body;

  if (!id || !name || price === undefined) {
    return res.status(400).json({ success: false, message: 'Plan ID, name, and price are required.' });
  }

  const planId = String(id).toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (db.getPlan(planId)) {
    return res.status(409).json({ success: false, message: `Plan with ID '${planId}' already exists.` });
  }

  const newPlan: PlanRecord = {
    id: planId,
    name: String(name),
    price: Number(price),
    inrPrice: inrPrice !== undefined ? Number(inrPrice) : Math.round(Number(price) * 83),
    currency: String(currency).toUpperCase(),
    billing: String(billing),
    duration: String(duration),
    maxActivations: Number(maxActivations),
    licenseType: licenseType as LicenseType,
    popular: Boolean(popular),
    badge: badge ? String(badge) : undefined,
    description: String(description || ''),
    features: Array.isArray(features) ? features : [],
    updatedAt: new Date().toISOString(),
  };

  db.savePlan(newPlan);

  return res.status(201).json({
    success: true,
    message: 'Plan created successfully.',
    plan: newPlan,
  });
});

/**
 * PUT /admin/plans/:id
 * Edit any plan's pricing, features, limits, and copy
 */
adminRouter.put('/plans/:id', (req: Request, res: Response) => {
  const plan = db.getPlan(req.params.id);
  if (!plan) {
    return res.status(404).json({ success: false, message: 'Plan not found.' });
  }

  const {
    name,
    price,
    inrPrice,
    currency,
    billing,
    duration,
    maxActivations,
    licenseType,
    popular,
    badge,
    description,
    features,
  } = req.body;

  if (name !== undefined) plan.name = String(name);
  if (price !== undefined) plan.price = Number(price);
  if (inrPrice !== undefined) plan.inrPrice = Number(inrPrice);
  if (currency !== undefined) plan.currency = String(currency).toUpperCase();
  if (billing !== undefined) plan.billing = String(billing);
  if (duration !== undefined) plan.duration = String(duration);
  if (maxActivations !== undefined) plan.maxActivations = Number(maxActivations);
  if (licenseType !== undefined) plan.licenseType = licenseType as LicenseType;
  if (popular !== undefined) plan.popular = Boolean(popular);
  if (badge !== undefined) plan.badge = badge ? String(badge) : undefined;
  if (description !== undefined) plan.description = String(description);
  if (features !== undefined && Array.isArray(features)) plan.features = features;

  db.savePlan(plan);

  return res.json({
    success: true,
    message: `Plan '${plan.name}' updated. Changes are live on customer portal!`,
    plan,
  });
});

/**
 * DELETE /admin/plans/:id
 * Deletes a pricing tier
 */
adminRouter.delete('/plans/:id', (req: Request, res: Response) => {
  const plan = db.getPlan(req.params.id);
  if (!plan) {
    return res.status(404).json({ success: false, message: 'Plan not found.' });
  }

  db.deletePlan(plan.id);
  return res.json({ success: true, message: `Plan '${plan.name}' removed.` });
});

/**
 * GET /admin/settings
 * Read current system & payment gateway settings
 */
adminRouter.get('/settings', (req: Request, res: Response) => {
  const settings = db.getSettings();
  return res.json({
    success: true,
    settings: {
      ...settings,
      // Mask secret for safety when returning to client
      razorpayKeySecretMasked: settings.razorpayKeySecret ? `${settings.razorpayKeySecret.substring(0, 4)}••••••••` : '',
    },
  });
});

/**
 * PUT /admin/settings
 * Update Razorpay keys, mode, and currency
 */
adminRouter.put('/settings', (req: Request, res: Response) => {
  const { razorpayKeyId, razorpayKeySecret, razorpayMode, currency, offlineGracePeriodDays } = req.body;

  const updates: any = {};
  if (razorpayKeyId !== undefined) updates.razorpayKeyId = String(razorpayKeyId).trim();
  if (razorpayKeySecret !== undefined && !razorpayKeySecret.includes('••••')) {
    updates.razorpayKeySecret = String(razorpayKeySecret).trim();
  }
  if (razorpayMode !== undefined) updates.razorpayMode = razorpayMode === 'live' ? 'live' : 'test';
  if (currency !== undefined) updates.currency = currency === 'INR' ? 'INR' : 'USD';
  if (offlineGracePeriodDays !== undefined) updates.offlineGracePeriodDays = Number(offlineGracePeriodDays);

  const updated = db.updateSettings(updates);

  return res.json({
    success: true,
    message: 'System and payment gateway settings saved successfully!',
    settings: {
      ...updated,
      razorpayKeySecretMasked: updated.razorpayKeySecret ? `${updated.razorpayKeySecret.substring(0, 4)}••••••••` : '',
    },
  });
});

// =========================================================================
// 3. PLUGIN RELEASE FILES MANAGEMENT (LIVE EDITOR & DEPLOY)
// =========================================================================

const ALLOWED_FILES: Record<string, { label: string; mime: string }> = {
  'SSPatchPro_standalone.xml': { label: 'Standalone XML (All-in-One)', mime: 'application/xml' },
  'SSPatchPro.xml': { label: 'Modular UserPlugin Descriptor XML', mime: 'application/xml' },
  'SSPatchPro.lua': { label: 'grandMA3 Lua Engine Script', mime: 'text/plain' },
  'README_HOW_TO_USE.txt': { label: 'Customer ReadMe & Installation Guide', mime: 'text/plain' },
};

/**
 * GET /admin/files
 * Returns file list with sizes, modification timestamps, line counts, and checksums
 */
adminRouter.get('/files', (req: Request, res: Response) => {
  const pluginDir = path.resolve(process.cwd(), 'plugin');
  const filesList = Object.entries(ALLOWED_FILES).map(([fileName, meta]) => {
    const filePath = path.join(pluginDir, fileName);
    let exists = false;
    let size = 0;
    let modifiedAt: string | null = null;
    let sha256 = '';
    let lineCount = 0;

    if (fs.existsSync(filePath)) {
      exists = true;
      const stats = fs.statSync(filePath);
      size = stats.size;
      modifiedAt = stats.mtime.toISOString();
      const content = fs.readFileSync(filePath, 'utf-8');
      lineCount = content.split('\n').length;
      sha256 = crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
    }

    return {
      fileName,
      label: meta.label,
      mime: meta.mime,
      exists,
      size,
      sizeKb: (size / 1024).toFixed(1),
      lineCount,
      sha256,
      modifiedAt,
    };
  });

  return res.json({ success: true, files: filesList });
});

/**
 * GET /admin/files/:fileName
 * Reads current file content for in-browser editing
 */
adminRouter.get('/files/:fileName', (req: Request, res: Response) => {
  const fileName = path.basename(req.params.fileName);
  if (!ALLOWED_FILES[fileName]) {
    return res.status(400).json({ success: false, message: 'Invalid or unauthorized file name.' });
  }

  const filePath = path.resolve(process.cwd(), 'plugin', fileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'File not found on server.' });
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const stats = fs.statSync(filePath);

  return res.json({
    success: true,
    fileName,
    label: ALLOWED_FILES[fileName].label,
    content,
    size: stats.size,
    lastModified: stats.mtime.toISOString(),
    lines: content.split('\n').length,
  });
});

/**
 * PUT /admin/files/:fileName
 * Updates file content directly on disk and deploys it live for downloads
 */
adminRouter.put('/files/:fileName', (req: Request, res: Response) => {
  const fileName = path.basename(req.params.fileName);
  if (!ALLOWED_FILES[fileName]) {
    return res.status(400).json({ success: false, message: 'Invalid or unauthorized file name.' });
  }

  const { content } = req.body;
  if (typeof content !== 'string') {
    return res.status(400).json({ success: false, message: 'File content must be a valid text string.' });
  }

  const filePath = path.resolve(process.cwd(), 'plugin', fileName);

  try {
    fs.writeFileSync(filePath, content, 'utf-8');
    const stats = fs.statSync(filePath);

    db.logEvent({
      licenseId: null,
      activationId: null,
      event: 'LICENSE_CREATED',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1',
      metadata: {
        type: 'ADMIN_FILE_UPDATED',
        fileName,
        size: stats.size,
        updatedAt: stats.mtime.toISOString(),
      },
    });

    return res.json({
      success: true,
      message: `File '${fileName}' successfully updated and deployed! All customer downloads now serve this version.`,
      fileName,
      size: stats.size,
      lastModified: stats.mtime.toISOString(),
      lines: content.split('\n').length,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: 'Failed to write file to disk: ' + err.message });
  }
});
