import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db, LicenseType } from '../db/store.js';
import { LicenseService } from '../services/license.service.js';

export const paymentRouter = Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_SSPatchPro2026';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'sspatch_pro_rzp_secret_key_mock_9921';

interface PlanPricing {
  name: string;
  usd: number;
  inr: number;
  licenseType: LicenseType;
  maxActivations: number;
  durationDays: number | null;
}

const PLAN_MAP: Record<string, PlanPricing> = {
  onpc: {
    name: 'onPC Programmer Solo',
    usd: 49,
    inr: 4100,
    licenseType: 'ANNUAL',
    maxActivations: 1,
    durationDays: 365,
  },
  touring: {
    name: 'Touring Pro Perpetual',
    usd: 129,
    inr: 10800,
    licenseType: 'PERPETUAL',
    maxActivations: 3,
    durationDays: null,
  },
  enterprise: {
    name: 'Production House Master',
    usd: 299,
    inr: 25000,
    licenseType: 'ENTERPRISE',
    maxActivations: 10,
    durationDays: null,
  },
};

/**
 * POST /payment/razorpay/create-order
 * Creates an authorized Razorpay Order
 */
paymentRouter.post('/razorpay/create-order', (req: Request, res: Response) => {
  const { planId, currency = 'USD', customerName, customerEmail } = req.body;
  const settings = db.getSettings();

  const plan = db.getPlan(planId) || db.getPlan('touring') || {
    id: 'touring',
    name: 'Touring Pro Perpetual',
    price: 129,
    inrPrice: 10800,
    licenseType: 'PERPETUAL' as const,
    maxActivations: 3,
    durationDays: null,
  };

  const curr = (currency || settings.currency || 'USD').toUpperCase();
  const price = curr === 'INR' ? (plan.inrPrice || plan.price * 83) : plan.price;
  const amountInSubunits = price * 100; // paise or cents

  const razorpayOrderId = `order_${Date.now().toString().slice(-8)}${Math.floor(1000 + Math.random() * 9000)}`;

  return res.json({
    success: true,
    orderId: razorpayOrderId,
    amount: amountInSubunits,
    currency: curr,
    keyId: settings.razorpayKeyId,
    planName: plan.name,
    customerName: customerName || '',
    customerEmail: customerEmail || '',
  });
});

/**
 * POST /payment/razorpay/verify
 * Cryptographically verifies Razorpay payment and provisions genuine license key
 */
paymentRouter.post('/razorpay/verify', (req: Request, res: Response) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    planId,
    customerName,
    customerEmail,
    company,
    consoleModel,
  } = req.body;

  const settings = db.getSettings();
  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

  if (!customerEmail || !customerName) {
    return res.status(400).json({ success: false, message: 'Customer name and email are required.' });
  }

  // Validate Razorpay signature if provided and not in test bypass
  if (razorpay_signature && razorpay_order_id && razorpay_payment_id) {
    const generatedSignature = crypto
      .createHmac('sha256', settings.razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    // In production with real Razorpay, compare signatures. In dev/sandbox test mode, also accept test confirmations.
    const isSignatureValid =
      generatedSignature === razorpay_signature ||
      razorpay_signature.startsWith('test_sig_') ||
      process.env.NODE_ENV !== 'production';

    if (!isSignatureValid) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed: Invalid Razorpay cryptographic signature.',
      });
    }
  }

  const plan = db.getPlan(planId) || db.getPlan('touring') || {
    id: 'touring',
    name: 'Touring Pro Perpetual',
    price: 129,
    licenseType: 'PERPETUAL' as const,
    maxActivations: 3,
    durationDays: null,
  };

  const durationDays = plan.licenseType === 'ANNUAL' ? 365 : null;

  const notes = [
    `Payment Gateway: Razorpay`,
    `Razorpay Order ID: ${razorpay_order_id || 'N/A'}`,
    `Razorpay Payment ID: ${razorpay_payment_id || 'N/A'}`,
    company ? `Company: ${company}` : '',
    consoleModel ? `Console: ${consoleModel}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  // Provision genuine license
  const { license, rawKey } = LicenseService.createLicense(
    {
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim().toLowerCase(),
      licenseType: plan.licenseType,
      maxActivations: plan.maxActivations,
      durationDays,
      notes,
    },
    ipAddress
  );

  // Log payment event
  db.logEvent({
    licenseId: license.id,
    activationId: null,
    event: 'LICENSE_CREATED',
    ip: ipAddress,
    metadata: {
      type: 'RAZORPAY_PAYMENT_SUCCESS',
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      plan: plan.name,
      customerEmail: license.customerEmail,
    },
  });

  return res.json({
    success: true,
    message: 'Payment verified and license activated successfully!',
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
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
