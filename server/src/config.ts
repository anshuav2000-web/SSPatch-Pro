import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

// Generate a deterministic or fallback key pair if not provided in env
const DEFAULT_SECRET = process.env.JWT_SECRET || 'sspatch_pro_jwt_super_secret_signing_key_min_32_bytes';

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  env: process.env.NODE_ENV || 'development',
  jwtSecret: DEFAULT_SECRET,
  adminSecret: process.env.ADMIN_SECRET || 'admin-sspatch-pro-master-token-change-in-prod',
  productId: process.env.PLUGIN_PRODUCT_ID || 'SSPATCH_PRO',
  currentPluginVersion: '1.0.0',
  minSupportedPluginVersion: '1.0.0',
  maxSupportedPluginVersion: '3.0.0',
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3000/api/v1',
  offlineGracePeriodDays: 7,
  defaultTrialDays: 7,
  defaultAnnualDays: 365,
  defaultMonthlyDays: 30,
};
