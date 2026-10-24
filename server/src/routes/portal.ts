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

/**
 * GET /portal/plans
 * Available license packages for customers (dynamic from admin settings)
 */
portalRouter.get('/plans', (req: Request, res: Response) => {
  return res.json({
    success: true,
    plans: db.listPlans(),
  });
});

/**
 * POST /portal/purchase
 * Customer self-service checkout: generates genuine license key, invoice, and downloads
 */
portalRouter.post('/purchase', (req: Request, res: Response) => {
  const { customerName, customerEmail, planId, company, consoleModel, paymentMethod } = req.body;
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  if (!customerName || !customerEmail) {
    return res.status(400).json({ success: false, message: 'Name and email are required.' });
  }

  const plan = db.getPlan(planId) || db.getPlan('touring') || {
    id: 'touring',
    name: 'Touring Pro Perpetual',
    price: 129,
    licenseType: 'PERPETUAL' as const,
    maxActivations: 3,
    duration: 'Perpetual',
  };

  const licenseType = plan.licenseType;
  const maxActivations = plan.maxActivations;
  const durationDays = plan.id === 'trial' ? 7 : plan.id === 'onpc' ? 365 : null;
  const price = plan.price;
  const planName = plan.name;

  const notes = [
    `Purchased via Customer Portal`,
    `Plan: ${planName} ($${price})`,
    company ? `Company: ${company}` : '',
    consoleModel ? `Primary Hardware: ${consoleModel}` : '',
    paymentMethod ? `Payment: ${paymentMethod}` : 'Instant Card',
  ].filter(Boolean).join(' | ');

  const { license, rawKey } = LicenseService.createLicense(
    {
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim().toLowerCase(),
      licenseType,
      maxActivations,
      durationDays,
      notes,
    },
    ipAddress
  );

  const orderId = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

  return res.status(201).json({
    success: true,
    message: 'Purchase completed successfully!',
    orderId,
    purchasedAt: new Date().toISOString(),
    planName,
    amount: price,
    rawKey,
    license: {
      id: license.id,
      customerName: license.customerName,
      customerEmail: license.customerEmail,
      licenseType: license.licenseType,
      maxActivations: license.maxActivations,
      expiresAt: license.expiresAt,
      startsAt: license.startsAt,
      status: license.status,
    },
    downloadLinks: {
      standaloneXml: '/api/v1/download/plugin-standalone-xml',
      xml: '/api/v1/download/plugin-xml',
      lua: '/api/v1/download/plugin-lua',
      readme: '/api/v1/download/readme',
    },
  });
});

/**
 * POST /portal/support-ticket
 * Customer support ticket creation with automated diagnostics
 */
portalRouter.post('/support-ticket', (req: Request, res: Response) => {
  const { customerEmail, customerName, licenseKey, grandMA3Version, consoleModel, category, subject, message } = req.body;
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  if (!customerEmail || !message) {
    return res.status(400).json({ success: false, message: 'Email and description are required.' });
  }

  const ticketId = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
  const text = (message + ' ' + (subject || '')).toLowerCase();

  // Smart automated diagnostic detection
  let autoDiagnosis: string | null = null;
  let actionSuggestion: string | null = null;

  if (text.includes('arithmetic') || text.includes('nil value') || text.includes('52') || text.includes('line 52')) {
    autoDiagnosis = 'Known Issue Detected: Lua Base64 Padding in grandMA3 (Line 52)';
    actionSuggestion =
      'This issue occurred in older plugin builds due to URL-safe token decoding. It has been 100% resolved in v1.0.1! Please download the updated "SSPatchPro_standalone.xml" from the Customer Portal Downloads tab and replace the file on your USB drive. No license reactivation is required.';
  } else if (text.includes('max') || text.includes('seats') || text.includes('limit') || text.includes('409') || text.includes('exceeded')) {
    autoDiagnosis = 'Activation Seat Limit Notice';
    actionSuggestion =
      'Your license key has reached its maximum console limit. You can instantly free up a seat by going to the "My Account & Licenses" tab in this portal, locating your old console, and clicking "Deactivate Console".';
  } else if (text.includes('usb') || text.includes('not showing') || text.includes('cannot find') || text.includes('import')) {
    autoDiagnosis = 'USB File Path / Formatting Check';
    actionSuggestion =
      'Ensure your USB stick is formatted as FAT32, and the XML file is copied to: USB:\\grandMA3\\gma3_library\\datapools\\plugins\\. In grandMA3, verify you select your USB drive in the top-right corner of the Import window.';
  } else if (text.includes('offline') || text.includes('network') || text.includes('internet') || text.includes('timeout')) {
    autoDiagnosis = 'Offline Lighting Network Operation';
    actionSuggestion =
      'SSPatch Pro provides a 7-day offline grace period. Activate your console once while connected to a local hotspot or production router with internet. Afterwards, your console will run completely offline in the lighting rig for 7 days without needing any internet connection.';
  }

  // Log in events
  db.logEvent({
    licenseId: null,
    activationId: null,
    event: 'LICENSE_CREATED', // Using existing store event type
    ip: ipAddress,
    metadata: {
      type: 'SUPPORT_TICKET_OPENED',
      ticketId,
      customerEmail,
      customerName: customerName || 'Valued Customer',
      category: category || 'GENERAL',
      subject: subject || 'Support Request',
      autoDiagnosis,
      grandMA3Version,
      consoleModel,
    },
  });

  return res.status(201).json({
    success: true,
    ticketId,
    status: 'RECEIVED',
    createdAt: new Date().toISOString(),
    autoDiagnosis,
    actionSuggestion,
    supportEmail: 'support@sspatchpro.com',
    message: 'Your ticket has been logged and assigned to the grandMA3 plugin engineering team.',
  });
});
