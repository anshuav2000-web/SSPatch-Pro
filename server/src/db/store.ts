import crypto from 'crypto';
import { prisma } from './prisma.js';
import type { Prisma } from '@prisma/client';

export type LicenseType = 'TRIAL' | 'MONTHLY' | 'ANNUAL' | 'PERPETUAL' | 'STUDIO' | 'ENTERPRISE';
export type LicenseStatus = 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'REVOKED' | 'SUSPENDED';
export type EventType =
  | 'LICENSE_CREATED'
  | 'ACTIVATION_SUCCESS'
  | 'ACTIVATION_FAILED'
  | 'VALIDATION_SUCCESS'
  | 'VALIDATION_FAILED'
  | 'DEACTIVATED'
  | 'LICENSE_REVOKED'
  | 'LICENSE_SUSPENDED'
  | 'DEVICE_RESET';

export interface LicenseRecord {
  id: string;
  licenseKeyHash: string;
  licenseKeyLast4: string;
  // For development display / initial generation receipt only
  _rawKey?: string;
  product: string;
  licenseType: LicenseType;
  status: LicenseStatus;
  customerName: string;
  customerEmail: string;
  maxActivations: number;
  activationCount: number;
  startsAt: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  revokedAt: string | null;
  notes: string | null;
}

export interface ActivationRecord {
  id: string;
  licenseId: string;
  deviceId: string;
  deviceName: string | null;
  grandmaVersion: string | null;
  pluginVersion: string | null;
  activatedAt: string;
  lastSeenAt: string;
  deactivatedAt: string | null;
  status: 'ACTIVE' | 'DEACTIVATED';
  ipAddress: string | null;
  metadata: Record<string, any> | null;
}

export interface LicenseEventRecord {
  id: string;
  licenseId: string | null;
  activationId: string | null;
  event: EventType;
  timestamp: string;
  ip: string | null;
  metadata: Record<string, any> | null;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: string;
  createdAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  name: string;
  company?: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  lastLoginAt: string;
}

export interface PlanRecord {
  id: string;
  name: string;
  price: number;
  inrPrice?: number;
  currency: string;
  billing: string;
  duration: string;
  maxActivations: number;
  licenseType: LicenseType;
  popular?: boolean;
  badge?: string;
  description: string;
  features: string[];
  updatedAt?: string;
}

export function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key.trim().toUpperCase()).digest('hex');
}

export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

// In-Memory Database Store with initial seed data
class DatabaseStore {
  public licenses: Map<string, LicenseRecord> = new Map();
  public activations: Map<string, ActivationRecord> = new Map();
  public events: LicenseEventRecord[] = [];
  public adminUsers: Map<string, AdminUserRecord> = new Map();
  public users: Map<string, UserRecord> = new Map();
  public plans: Map<string, PlanRecord> = new Map();

  // True when DATABASE_URL is set and the initial Postgres connection check
  // in init() succeeded. When false, the store behaves exactly as the
  // original in-memory-only implementation did.
  public dbEnabled = !!process.env.DATABASE_URL;

  constructor() {
    // Always seed the in-memory Maps synchronously so the app works
    // immediately even before init() resolves (or if there's no DB at all).
    this.seedInitialData();
  }

  /**
   * Call once at server startup (before accepting traffic). If DATABASE_URL
   * is configured, this either loads existing rows from Postgres into the
   * in-memory Maps (replacing the seed data), or — on a brand new empty
   * database — persists the in-memory seed data to Postgres so there's a
   * starting point. All reads/writes continue to go through the fast
   * synchronous Map-based API below; this just keeps Postgres as the
   * durable copy.
   */
  async init(): Promise<void> {
    if (!this.dbEnabled) {
      console.log('[DB] No DATABASE_URL set — running with in-memory storage only (data resets on restart).');
      return;
    }
    try {
      const licenseCount = await prisma.license.count();
      if (licenseCount === 0) {
        console.log('[DB] Connected to Postgres (empty database) — seeding initial data...');
        await this.persistAll();
      } else {
        console.log('[DB] Connected to Postgres — loading existing data...');
        await this.loadAll();
      }
      console.log('[DB] Ready. Data will now persist across restarts.');
    } catch (err) {
      console.error('[DB] Could not connect to Postgres — falling back to in-memory storage for this run:', err);
      this.dbEnabled = false;
    }
  }

  private async persistAll(): Promise<void> {
    for (const admin of this.adminUsers.values()) {
      await prisma.adminUser.upsert({
        where: { id: admin.id },
        create: this.adminToRow(admin),
        update: this.adminToRow(admin),
      });
    }
    for (const user of this.users.values()) {
      await prisma.user.upsert({
        where: { id: user.id },
        create: this.userToRow(user),
        update: this.userToRow(user),
      });
    }
    for (const plan of this.plans.values()) {
      await prisma.plan.upsert({
        where: { id: plan.id },
        create: this.planToRow(plan),
        update: this.planToRow(plan),
      });
    }
    for (const lic of this.licenses.values()) {
      await prisma.license.upsert({
        where: { id: lic.id },
        create: this.licenseToRow(lic),
        update: this.licenseToRow(lic),
      });
    }
    for (const act of this.activations.values()) {
      await prisma.activation.upsert({
        where: { id: act.id },
        create: this.activationToRow(act),
        update: this.activationToRow(act),
      });
    }
    for (const evt of this.events) {
      await prisma.licenseEvent.upsert({
        where: { id: evt.id },
        create: this.eventToRow(evt),
        update: this.eventToRow(evt),
      });
    }
  }

  private async loadAll(): Promise<void> {
    const [licenses, activations, events, admins, users, plans] = await Promise.all([
      prisma.license.findMany(),
      prisma.activation.findMany(),
      prisma.licenseEvent.findMany({ orderBy: { timestamp: 'desc' } }),
      prisma.adminUser.findMany(),
      prisma.user.findMany(),
      prisma.plan.findMany(),
    ]);

    this.licenses.clear();
    for (const row of licenses) this.licenses.set(row.id, this.rowToLicense(row));

    this.activations.clear();
    for (const row of activations) this.activations.set(row.id, this.rowToActivation(row));

    this.events.length = 0;
    for (const row of events) this.events.push(this.rowToEvent(row));

    this.adminUsers.clear();
    for (const row of admins) this.adminUsers.set(row.id, this.rowToAdmin(row));

    if (users.length > 0) {
      this.users.clear();
      for (const row of users) this.users.set(row.id, this.rowToUser(row));
    }

    if (plans.length > 0) {
      this.plans.clear();
      for (const row of plans) this.plans.set(row.id, this.rowToPlan(row));
    }
  }

  // --- Row <-> Record converters ---------------------------------------

  private licenseToRow(lic: LicenseRecord): Prisma.LicenseUncheckedCreateInput {
    return {
      id: lic.id,
      licenseKeyHash: lic.licenseKeyHash,
      licenseKeyLast4: lic.licenseKeyLast4,
      product: lic.product,
      licenseType: lic.licenseType,
      status: lic.status,
      customerName: lic.customerName,
      customerEmail: lic.customerEmail,
      maxActivations: lic.maxActivations,
      activationCount: lic.activationCount,
      startsAt: new Date(lic.startsAt),
      expiresAt: lic.expiresAt ? new Date(lic.expiresAt) : null,
      createdAt: new Date(lic.createdAt),
      updatedAt: new Date(lic.updatedAt),
      revokedAt: lic.revokedAt ? new Date(lic.revokedAt) : null,
      notes: lic.notes,
    };
  }

  private rowToLicense(row: any): LicenseRecord {
    return {
      id: row.id,
      licenseKeyHash: row.licenseKeyHash,
      licenseKeyLast4: row.licenseKeyLast4,
      product: row.product,
      licenseType: row.licenseType,
      status: row.status,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      maxActivations: row.maxActivations,
      activationCount: row.activationCount,
      startsAt: row.startsAt.toISOString(),
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
      notes: row.notes,
    };
  }

  private activationToRow(act: ActivationRecord): Prisma.ActivationUncheckedCreateInput {
    return {
      id: act.id,
      licenseId: act.licenseId,
      deviceId: act.deviceId,
      deviceName: act.deviceName,
      grandmaVersion: act.grandmaVersion,
      pluginVersion: act.pluginVersion,
      activatedAt: new Date(act.activatedAt),
      lastSeenAt: new Date(act.lastSeenAt),
      deactivatedAt: act.deactivatedAt ? new Date(act.deactivatedAt) : null,
      status: act.status,
      ipAddress: act.ipAddress,
      metadata: act.metadata ?? undefined,
    };
  }

  private rowToActivation(row: any): ActivationRecord {
    return {
      id: row.id,
      licenseId: row.licenseId,
      deviceId: row.deviceId,
      deviceName: row.deviceName,
      grandmaVersion: row.grandmaVersion,
      pluginVersion: row.pluginVersion,
      activatedAt: row.activatedAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
      deactivatedAt: row.deactivatedAt ? row.deactivatedAt.toISOString() : null,
      status: row.status,
      ipAddress: row.ipAddress,
      metadata: row.metadata,
    };
  }

  private eventToRow(evt: LicenseEventRecord): Prisma.LicenseEventUncheckedCreateInput {
    return {
      id: evt.id,
      licenseId: evt.licenseId,
      activationId: evt.activationId,
      event: evt.event,
      timestamp: new Date(evt.timestamp),
      ip: evt.ip,
      metadata: evt.metadata ?? undefined,
    };
  }

  private rowToEvent(row: any): LicenseEventRecord {
    return {
      id: row.id,
      licenseId: row.licenseId,
      activationId: row.activationId,
      event: row.event,
      timestamp: row.timestamp.toISOString(),
      ip: row.ip,
      metadata: row.metadata,
    };
  }

  private adminToRow(admin: AdminUserRecord): Prisma.AdminUserUncheckedCreateInput {
    return {
      id: admin.id,
      email: admin.email,
      passwordHash: admin.passwordHash,
      name: admin.name,
      role: admin.role,
      createdAt: new Date(admin.createdAt),
      updatedAt: new Date(admin.createdAt),
    };
  }

  private rowToAdmin(row: any): AdminUserRecord {
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      name: row.name,
      role: row.role,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private userToRow(user: UserRecord): Prisma.UserUncheckedCreateInput {
    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      salt: user.salt,
      name: user.name,
      company: user.company ?? null,
      role: user.role,
      createdAt: new Date(user.createdAt),
      lastLoginAt: new Date(user.lastLoginAt),
    };
  }

  private rowToUser(row: any): UserRecord {
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      salt: row.salt,
      name: row.name,
      company: row.company ?? undefined,
      role: row.role,
      createdAt: row.createdAt.toISOString(),
      lastLoginAt: row.lastLoginAt.toISOString(),
    };
  }

  private planToRow(plan: PlanRecord): Prisma.PlanUncheckedCreateInput {
    return {
      id: plan.id,
      name: plan.name,
      price: plan.price,
      inrPrice: plan.inrPrice ?? null,
      currency: plan.currency,
      billing: plan.billing,
      duration: plan.duration,
      maxActivations: plan.maxActivations,
      licenseType: plan.licenseType,
      popular: plan.popular ?? false,
      badge: plan.badge ?? null,
      description: plan.description,
      features: plan.features,
      updatedAt: plan.updatedAt ? new Date(plan.updatedAt) : new Date(),
    };
  }

  private rowToPlan(row: any): PlanRecord {
    return {
      id: row.id,
      name: row.name,
      price: Number(row.price),
      inrPrice: row.inrPrice ? Number(row.inrPrice) : undefined,
      currency: row.currency,
      billing: row.billing,
      duration: row.duration,
      maxActivations: row.maxActivations,
      licenseType: row.licenseType,
      popular: row.popular,
      badge: row.badge ?? undefined,
      description: row.description,
      features: Array.isArray(row.features) ? row.features : [],
      updatedAt: row.updatedAt?.toISOString(),
    };
  }

  private seedInitialData() {
    // 0. Seed Default Commercial Plans (Trial option removed per request)
    const defaultPlans: PlanRecord[] = [
      {
        id: 'onpc',
        name: 'onPC Programmer Solo',
        price: 49,
        inrPrice: 4100,
        currency: 'USD',
        billing: 'per year',
        duration: '1 Year',
        maxActivations: 1,
        licenseType: 'ANNUAL',
        popular: false,
        description: 'Ideal for freelance lighting programmers using grandMA3 onPC for prep, previz, and shows.',
        features: [
          '1 grandMA3 onPC or Console seat',
          'Full gapless & offset fixture auto-patching',
          'Multi-instance LED bar & strobe engine',
          'Air-gapped offline operation at gigs',
          'Free software updates for 12 months',
          'Email support with 24h turnaround',
        ],
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'touring',
        name: 'Touring Pro Perpetual',
        price: 129,
        inrPrice: 10800,
        currency: 'USD',
        billing: 'lifetime',
        duration: 'Perpetual',
        maxActivations: 3,
        licenseType: 'PERPETUAL',
        popular: true,
        badge: 'MOST POPULAR',
        description: 'The industry favorite for touring designers. Covers FOH Console, Backup Console, and Previz onPC.',
        features: [
          '3 grandMA3 Console seats (Main + Backup + onPC)',
          'Perpetual lifetime license (Never expires)',
          'Offline token cache (No internet required at gig)',
          'Self-service seat transfer & console deactivation',
          'Includes Standalone XML + Lua modular files',
          'Priority touring support hotline & ticket system',
        ],
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'enterprise',
        name: 'Production House Master',
        price: 299,
        inrPrice: 25000,
        currency: 'USD',
        billing: 'lifetime',
        duration: 'Perpetual',
        maxActivations: 10,
        licenseType: 'ENTERPRISE',
        popular: false,
        badge: 'STUDIO & RENTAL',
        description: 'Designed for lighting rental houses, studios, venues, and festival staging fleets.',
        features: [
          '10 grandMA3 Console seats across your fleet',
          'Perpetual lifetime license with multi-desk sync',
          'Full central license management portal',
          'Dedicated 24/7 emergency touring phone support',
          'Custom fixture profile & macro consultation',
          'Multi-user invoice & company tax receipt',
        ],
        updatedAt: new Date().toISOString(),
      },
    ];

    defaultPlans.forEach((p) => this.plans.set(p.id, p));

    // 1. Seed Demo Admin Users
    const adminId = 'admin-user-001';
    const adminSalt = generateSalt();
    this.users.set(adminId, {
      id: adminId,
      email: 'admin@sspatchpro.com',
      passwordHash: hashPassword('AdminPass2026!', adminSalt),
      salt: adminSalt,
      name: 'System Administrator',
      company: 'SSPatch Pro Systems',
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    });

    const userOwnerId = 'admin-anshu-001';
    const anshuSalt = generateSalt();
    this.users.set(userOwnerId, {
      id: userOwnerId,
      email: 'anshuav2000@gmail.com',
      passwordHash: hashPassword('AdminPass2026!', anshuSalt),
      salt: anshuSalt,
      name: 'Anshu (Administrator)',
      company: 'SSPatch Pro Lead',
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    });

    this.adminUsers.set(adminId, {
      id: adminId,
      email: 'admin@sspatchpro.com',
      passwordHash: crypto.createHash('sha256').update('AdminPass2026!').digest('hex'),
      name: 'System Administrator',
      role: 'SUPER_ADMIN',
      createdAt: new Date().toISOString(),
    });

    // 2. Seed Demo Customer User (owns the annual license)
    const sarahId = 'user-sarah-001';
    const sarahSalt = generateSalt();
    this.users.set(sarahId, {
      id: sarahId,
      email: 'sarah@skynet-lighting.com',
      passwordHash: hashPassword('Password123!', sarahSalt),
      salt: sarahSalt,
      name: 'Sarah Connor',
      company: 'Skynet Lighting & FX',
      role: 'USER',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    });

    // 3. Seed Demo Customer User (new programmer without license)
    const alexId = 'user-alex-002';
    const alexSalt = generateSalt();
    this.users.set(alexId, {
      id: alexId,
      email: 'programmer@lighting.net',
      passwordHash: hashPassword('Password123!', alexSalt),
      salt: alexSalt,
      name: 'Alex Rivera',
      company: 'Freelance Programmer',
      role: 'USER',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    });

    // 2. Seed Test Licenses
    const testKeys = [
      {
        key: 'SSP-7K4P-X92M-8QZT-4R7N',
        name: 'Sarah Connor',
        email: 'sarah@skynet-lighting.com',
        type: 'ANNUAL' as LicenseType,
        max: 3,
        days: 365,
        notes: 'Production Tour License - European Arena Rig',
      },
      {
        key: 'SSP-PERP-MA3P-9921-PRO1',
        name: 'Marcus Vance',
        email: 'marcus.vance@lxproductions.co.uk',
        type: 'PERPETUAL' as LicenseType,
        max: 5,
        days: null,
        notes: 'Enterprise Studio Master Key',
      },
      {
        key: 'SSP-FEST-DEMO-2026-LIVE',
        name: 'Alex Rivera',
        email: 'alex.r@festivalstage.de',
        type: 'ANNUAL' as LicenseType,
        max: 1,
        days: 365,
        notes: 'Annual Festival Stage License',
      },
      {
        key: 'SSP-EXPR-PAST-1002-OLD1',
        name: 'Old Touring Rig',
        email: 'tour@legacyevents.com',
        type: 'MONTHLY' as LicenseType,
        max: 2,
        days: -10, // already expired
        notes: 'Expired 10 days ago for testing',
      },
      {
        key: 'SSP-REVK-BLCK-9900-VOID',
        name: 'Compromised Venue',
        email: 'breached@darkvenue.org',
        type: 'ANNUAL' as LicenseType,
        max: 2,
        days: 120,
        notes: 'Revoked due to security violation',
      },
    ];

    const now = new Date();

    testKeys.forEach((k, idx) => {
      const id = `lic-${1000 + idx}`;
      const expiresAt =
        k.days === null
          ? null
          : new Date(now.getTime() + k.days * 24 * 60 * 60 * 1000).toISOString();

      let status: LicenseStatus = 'ACTIVE';
      let revokedAt: string | null = null;

      if (k.key.includes('EXPR')) {
        status = 'EXPIRED';
      } else if (k.key.includes('REVK')) {
        status = 'REVOKED';
        revokedAt = new Date(now.getTime() - 2 * 24 * 3600 * 1000).toISOString();
      }

      const lic: LicenseRecord = {
        id,
        licenseKeyHash: hashKey(k.key),
        licenseKeyLast4: k.key.slice(-4),
        _rawKey: k.key,
        product: 'SSPATCH_PRO',
        licenseType: k.type,
        status,
        customerName: k.name,
        customerEmail: k.email,
        maxActivations: k.max,
        activationCount: 0,
        startsAt: new Date(now.getTime() - 14 * 24 * 3600 * 1000).toISOString(),
        expiresAt,
        createdAt: new Date(now.getTime() - 14 * 24 * 3600 * 1000).toISOString(),
        updatedAt: now.toISOString(),
        revokedAt,
        notes: k.notes,
      };

      this.licenses.set(id, lic);

      // Seed activation for the first key
      if (idx === 0) {
        const actId = 'act-1001';
        lic.activationCount = 1;
        this.activations.set(actId, {
          id: actId,
          licenseId: id,
          deviceId: 'GMA3-CONSOLE-FULLSIZE-SN4892',
          deviceName: 'FOH grandMA3 Fullsize',
          grandmaVersion: '2.3.2.0',
          pluginVersion: '1.0.0',
          activatedAt: new Date(now.getTime() - 5 * 24 * 3600 * 1000).toISOString(),
          lastSeenAt: now.toISOString(),
          deactivatedAt: null,
          status: 'ACTIVE',
          ipAddress: '192.168.1.105',
          metadata: { os: 'Linux Embedded', resolution: '1920x1080' },
        });

        this.events.push({
          id: `evt-${Date.now()}-1`,
          licenseId: id,
          activationId: actId,
          event: 'ACTIVATION_SUCCESS',
          timestamp: new Date(now.getTime() - 5 * 24 * 3600 * 1000).toISOString(),
          ip: '192.168.1.105',
          metadata: { device: 'FOH grandMA3 Fullsize' },
        });
      }

      this.events.push({
        id: `evt-${Date.now()}-${idx + 10}`,
        licenseId: id,
        activationId: null,
        event: 'LICENSE_CREATED',
        timestamp: lic.createdAt,
        ip: '127.0.0.1',
        metadata: { createdBy: 'SYSTEM_SEED', type: lic.licenseType },
      });
    });
  }

  // License Queries
  getLicenseById(id: string): LicenseRecord | undefined {
    return this.licenses.get(id);
  }

  getLicenseByKeyHash(hash: string): LicenseRecord | undefined {
    for (const lic of this.licenses.values()) {
      if (lic.licenseKeyHash === hash) {
        return lic;
      }
    }
    return undefined;
  }

  listLicenses(): LicenseRecord[] {
    return Array.from(this.licenses.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  saveLicense(license: LicenseRecord): LicenseRecord {
    this.licenses.set(license.id, license);
    if (this.dbEnabled) {
      prisma.license
        .upsert({
          where: { id: license.id },
          create: this.licenseToRow(license),
          update: this.licenseToRow(license),
        })
        .catch((err) => console.error('[DB] Failed to persist license:', err));
    }
    return license;
  }

  // Activation Queries
  getActivation(licenseId: string, deviceId: string): ActivationRecord | undefined {
    for (const act of this.activations.values()) {
      if (act.licenseId === licenseId && act.deviceId === deviceId && act.status === 'ACTIVE') {
        return act;
      }
    }
    return undefined;
  }

  getActivationById(id: string): ActivationRecord | undefined {
    return this.activations.get(id);
  }

  listActivationsForLicense(licenseId: string): ActivationRecord[] {
    return Array.from(this.activations.values()).filter((a) => a.licenseId === licenseId);
  }

  listAllActivations(): ActivationRecord[] {
    return Array.from(this.activations.values()).sort(
      (a, b) => new Date(b.activatedAt).getTime() - new Date(a.activatedAt).getTime()
    );
  }

  saveActivation(activation: ActivationRecord): ActivationRecord {
    this.activations.set(activation.id, activation);
    if (this.dbEnabled) {
      const parentLic = this.licenses.get(activation.licenseId);
      const ensureParent = parentLic
        ? prisma.license.upsert({
            where: { id: parentLic.id },
            create: this.licenseToRow(parentLic),
            update: this.licenseToRow(parentLic),
          })
        : Promise.resolve();

      ensureParent
        .then(() =>
          prisma.activation.upsert({
            where: { id: activation.id },
            create: this.activationToRow(activation),
            update: this.activationToRow(activation),
          })
        )
        .catch((err) => {
          if (process.env.NODE_ENV !== 'test') {
            console.error('[DB] Failed to persist activation:', err);
          }
        });
    }
    return activation;
  }

  // Audit Events
  logEvent(event: Omit<LicenseEventRecord, 'id' | 'timestamp'>): LicenseEventRecord {
    const record: LicenseEventRecord = {
      ...event,
      id: `evt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    this.events.unshift(record); // newest first
    if (this.dbEnabled) {
      const parentLic = record.licenseId ? this.licenses.get(record.licenseId) : undefined;
      const ensureLicense = parentLic
        ? prisma.license.upsert({
            where: { id: parentLic.id },
            create: this.licenseToRow(parentLic),
            update: this.licenseToRow(parentLic),
          })
        : Promise.resolve();

      ensureLicense
        .then(async () => {
          let safeActivationId = record.activationId;
          if (safeActivationId) {
            const actInDb = await prisma.activation.findUnique({ where: { id: safeActivationId } }).catch(() => null);
            if (!actInDb) safeActivationId = null;
          }
          let safeLicenseId = record.licenseId;
          if (safeLicenseId) {
            const licInDb = await prisma.license.findUnique({ where: { id: safeLicenseId } }).catch(() => null);
            if (!licInDb) safeLicenseId = null;
          }
          await prisma.licenseEvent.create({
            data: {
              ...this.eventToRow(record),
              licenseId: safeLicenseId,
              activationId: safeActivationId,
            },
          });
        })
        .catch((err) => {
          if (process.env.NODE_ENV !== 'test') {
            console.error('[DB] Failed to persist event:', err);
          }
        });
    }
    return record;
  }

  listEvents(limit = 100): LicenseEventRecord[] {
    return this.events.slice(0, limit);
  }

  // User Management
  getUserById(id: string): UserRecord | undefined {
    return this.users.get(id);
  }

  getUserByEmail(email: string): UserRecord | undefined {
    const q = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === q) return u;
    }
    return undefined;
  }

  saveUser(user: UserRecord): UserRecord {
    this.users.set(user.id, user);
    if (this.dbEnabled) {
      prisma.user
        .upsert({
          where: { id: user.id },
          create: this.userToRow(user),
          update: this.userToRow(user),
        })
        .catch((err) => console.error('[DB] Failed to persist user:', err));
    }
    return user;
  }

  deleteUser(id: string): boolean {
    const res = this.users.delete(id);
    if (this.dbEnabled) {
      prisma.user
        .delete({ where: { id } })
        .catch((err) => console.error('[DB] Failed to delete user from db:', err));
    }
    return res;
  }

  listUsers(): UserRecord[] {
    return Array.from(this.users.values());
  }

  // Plan Management (Dynamic pricing & packages)
  getPlan(id: string): PlanRecord | undefined {
    return this.plans.get(id);
  }

  listPlans(): PlanRecord[] {
    return Array.from(this.plans.values());
  }

  savePlan(plan: PlanRecord): PlanRecord {
    plan.updatedAt = new Date().toISOString();
    this.plans.set(plan.id, plan);
    if (this.dbEnabled) {
      prisma.plan
        .upsert({
          where: { id: plan.id },
          create: this.planToRow(plan),
          update: this.planToRow(plan),
        })
        .catch((err) => console.error('[DB] Failed to persist plan:', err));
    }
    return plan;
  }

  deletePlan(id: string): boolean {
    const res = this.plans.delete(id);
    if (this.dbEnabled) {
      prisma.plan
        .delete({ where: { id } })
        .catch((err) => console.error('[DB] Failed to delete plan from db:', err));
    }
    return res;
  }

  // System & Payment Gateway Settings
  public settings = {
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_SSPatchPro2026',
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || 'sspatch_pro_rzp_secret_key_mock_9921',
    razorpayMode: (process.env.RAZORPAY_MODE as 'live' | 'test') || 'live',
    currency: (process.env.DEFAULT_CURRENCY as 'USD' | 'INR') || 'USD',
    offlineGracePeriodDays: 7,
  };

  getSettings() {
    return { ...this.settings };
  }

  updateSettings(updates: Partial<typeof this.settings>) {
    this.settings = { ...this.settings, ...updates };
    return { ...this.settings };
  }
}

export const db = new DatabaseStore();
