import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db, hashPassword, generateSalt, UserRecord } from '../db/store.js';
import { config } from '../config.js';

export const authRouter = Router();

function generateToken(payload: { userId: string; email: string; role: 'USER' | 'ADMIN'; name: string }): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '30d' });
}

function getUserLicenses(email: string) {
  const q = email.toLowerCase().trim();
  return db.listLicenses().filter((l) => l.customerEmail.toLowerCase() === q);
}

/**
 * POST /auth/register
 * Customer signup
 */
authRouter.post('/register', (req: Request, res: Response) => {
  const { email, password, name, company } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required.',
    });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.',
    });
  }

  // Check existing user
  const existing = db.getUserByEmail(cleanEmail);
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists. Please log in.',
    });
  }

  const salt = generateSalt();
  const passwordHash = hashPassword(String(password), salt);
  const now = new Date().toISOString();

  const newUser: UserRecord = {
    id: `usr-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    email: cleanEmail,
    passwordHash,
    salt,
    name: String(name).trim(),
    company: company ? String(company).trim() : undefined,
    role: 'USER',
    createdAt: now,
    lastLoginAt: now,
  };

  db.saveUser(newUser);

  const token = generateToken({
    userId: newUser.id,
    email: newUser.email,
    role: newUser.role,
    name: newUser.name,
  });

  const licenses = getUserLicenses(newUser.email);

  return res.status(201).json({
    success: true,
    message: 'Account successfully registered!',
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      company: newUser.company,
      role: newUser.role,
    },
    hasPurchasedLicense: licenses.some((l) => l.status === 'ACTIVE'),
    licenses,
  });
});

/**
 * POST /auth/login
 * Customer login
 */
authRouter.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const user = db.getUserByEmail(cleanEmail);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const calculatedHash = hashPassword(String(password), user.salt);
  if (calculatedHash !== user.passwordHash) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  user.lastLoginAt = new Date().toISOString();
  db.saveUser(user);

  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  const licenses = getUserLicenses(user.email);

  return res.json({
    success: true,
    message: 'Welcome back!',
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      company: user.company,
      role: user.role,
    },
    hasPurchasedLicense: licenses.some((l) => l.status === 'ACTIVE'),
    licenses,
  });
});

/**
 * POST /auth/admin-login
 * Secure Admin Login (Restricted to Admin Console)
 */
authRouter.post('/admin-login', (req: Request, res: Response) => {
  const { email, password, adminKey } = req.body;

  // Option 1: Direct Master Key Authentication
  if (adminKey && adminKey === config.adminSecret) {
    const adminToken = jwt.sign(
      { userId: 'admin-master', email: 'admin@sspatchpro.com', role: 'ADMIN', name: 'Master Administrator' },
      config.jwtSecret,
      { expiresIn: '7d' }
    );
    return res.json({
      success: true,
      token: adminToken,
      user: {
        id: 'admin-master',
        email: 'admin@sspatchpro.com',
        name: 'Master Administrator',
        role: 'ADMIN',
      },
    });
  }

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Admin email and password required.',
    });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const user = db.getUserByEmail(cleanEmail);

  if (!user || user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You do not have administrator privileges.',
    });
  }

  const calculatedHash = hashPassword(String(password), user.salt);
  if (calculatedHash !== user.passwordHash) {
    return res.status(401).json({
      success: false,
      message: 'Invalid administrator credentials.',
    });
  }

  user.lastLoginAt = new Date().toISOString();
  db.saveUser(user);

  const adminToken = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  return res.json({
    success: true,
    message: 'Admin authentication verified.',
    token: adminToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  });
});

/**
 * GET /auth/me
 * Validate current session and fetch user licenses
 */
authRouter.get('/me', (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'No authorization token provided.' });
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as any;
    const user = db.getUserById(decoded.userId) || db.getUserByEmail(decoded.email);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const licenses = getUserLicenses(user.email);
    const hasPurchasedLicense = licenses.some((l) => l.status === 'ACTIVE');

    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        company: user.company,
        role: user.role,
      },
      hasPurchasedLicense,
      licenses,
    });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
  }
});
