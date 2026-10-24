-- ============================================================================
-- SSPatch Pro - Production Supabase SQL Editor Setup Script
-- ============================================================================
-- Platform: Supabase PostgreSQL (Postgres 15+)
-- Description: Sets up all tables, enums, triggers, indexes, Row Level Security (RLS)
--              policies, and initial seed data for SSPatch Pro licensing system.
--
-- HOW TO USE IN SUPABASE:
-- 1. Open your Supabase Dashboard: https://supabase.com/dashboard/project/<your-project-id>
-- 2. Click "SQL Editor" in the left navigation sidebar.
-- 3. Click "+ New query".
-- 4. Paste this entire file into the SQL Editor.
-- 5. Click "Run" (or press Ctrl+Enter / Cmd+Enter).
-- 6. All tables, functions, indexes, and initial data will be created!
-- ============================================================================

-- Step 1: Enable Necessary PostgreSQL Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Step 2: Idempotent Custom Types (ENUMs)
-- ============================================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'license_type') THEN
    CREATE TYPE license_type AS ENUM (
      'TRIAL',
      'MONTHLY',
      'ANNUAL',
      'PERPETUAL',
      'STUDIO',
      'ENTERPRISE'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'license_status') THEN
    CREATE TYPE license_status AS ENUM (
      'ACTIVE',
      'INACTIVE',
      'EXPIRED',
      'REVOKED',
      'SUSPENDED'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'event_type') THEN
    CREATE TYPE event_type AS ENUM (
      'LICENSE_CREATED',
      'ACTIVATION_SUCCESS',
      'ACTIVATION_FAILED',
      'VALIDATION_SUCCESS',
      'VALIDATION_FAILED',
      'DEACTIVATED',
      'LICENSE_REVOKED',
      'LICENSE_SUSPENDED',
      'DEVICE_RESET'
    );
  END IF;
END $$;

-- ============================================================================
-- Step 3: Trigger Helper Function for Automatic updated_at Timestamps
-- ============================================================================
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Step 4: Tables
-- ============================================================================

-- 4.1 Admin Users (SSPatch Pro Operator Accounts)
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'ADMIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.2 Customer Portal Users (Lighting Designers & Programmers)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  role TEXT NOT NULL DEFAULT 'USER',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.3 Commercial Pricing Plans (Dynamic Store Catalog)
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  inr_price NUMERIC(10, 2),
  currency TEXT NOT NULL DEFAULT 'USD',
  billing TEXT NOT NULL DEFAULT 'per year',
  duration TEXT NOT NULL,
  max_activations INT NOT NULL DEFAULT 1,
  license_type license_type NOT NULL DEFAULT 'ANNUAL',
  popular BOOLEAN NOT NULL DEFAULT false,
  badge TEXT,
  description TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.4 Licenses (Core Entitlements & Key Hashes)
CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  license_key_hash TEXT UNIQUE NOT NULL,
  license_key_last4 TEXT NOT NULL,
  product TEXT NOT NULL DEFAULT 'SSPATCH_PRO',
  license_type license_type NOT NULL DEFAULT 'ANNUAL',
  status license_status NOT NULL DEFAULT 'ACTIVE',
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  max_activations INT NOT NULL DEFAULT 2,
  activation_count INT NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  revoked_at TIMESTAMPTZ,
  notes TEXT
);

-- 4.5 Device Activations (grandMA3 Console & onPC Seat Bindings)
CREATE TABLE IF NOT EXISTS activations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  license_id TEXT NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  device_name TEXT,
  grandma_version TEXT,
  plugin_version TEXT,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  deactivated_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  ip_address TEXT,
  metadata JSONB,
  CONSTRAINT uq_activations_license_device UNIQUE (license_id, device_id)
);

-- 4.6 License Audit Events (Security & Diagnostic Trail)
CREATE TABLE IF NOT EXISTS license_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  license_id TEXT REFERENCES licenses(id) ON DELETE CASCADE,
  activation_id TEXT REFERENCES activations(id) ON DELETE SET NULL,
  event event_type NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  ip TEXT,
  metadata JSONB
);

-- 4.7 System Settings (Payment Gateway, Razorpay Keys, Currency & Grace Period)
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4.8 Plugin Release Files (Distribution Assets for grandMA3 USB & FTP)
CREATE TABLE IF NOT EXISTS plugin_release_files (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  filename TEXT NOT NULL,
  version TEXT NOT NULL,
  file_type TEXT NOT NULL, -- 'XML' | 'LUA' | 'ZIP'
  content TEXT NOT NULL,
  checksum TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================================
-- Step 5: Triggers for Automatic updated_at
-- ============================================================================
DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_plans_updated_at ON plans;
CREATE TRIGGER trg_plans_updated_at
  BEFORE UPDATE ON plans
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_licenses_updated_at ON licenses;
CREATE TRIGGER trg_licenses_updated_at
  BEFORE UPDATE ON licenses
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_system_settings_updated_at ON system_settings;
CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON system_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_plugin_release_files_updated_at ON plugin_release_files;
CREATE TRIGGER trg_plugin_release_files_updated_at
  BEFORE UPDATE ON plugin_release_files
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- ============================================================================
-- Step 6: High-Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_licenses_key_hash ON licenses(license_key_hash);
CREATE INDEX IF NOT EXISTS idx_licenses_customer_email ON licenses(customer_email);
CREATE INDEX IF NOT EXISTS idx_licenses_status ON licenses(status);
CREATE INDEX IF NOT EXISTS idx_licenses_created_at ON licenses(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activations_license_id ON activations(license_id);
CREATE INDEX IF NOT EXISTS idx_activations_device_id ON activations(device_id);
CREATE INDEX IF NOT EXISTS idx_activations_status ON activations(status);
CREATE INDEX IF NOT EXISTS idx_activations_last_seen ON activations(last_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_license_events_license_id ON license_events(license_id);
CREATE INDEX IF NOT EXISTS idx_license_events_timestamp ON license_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_license_events_event ON license_events(event);

CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ============================================================================
-- Step 7: Supabase Row Level Security (RLS) Configuration
-- ============================================================================
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE activations ENABLE ROW LEVEL SECURITY;
ALTER TABLE license_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE plugin_release_files ENABLE ROW LEVEL SECURITY;

-- 7.1 Backend Service Role Full Access (Node.js Express API Server)
-- The Supabase service_role key automatically bypasses RLS, but these explicit
-- policies ensure unrestricted access if accessed via standard queries.
DROP POLICY IF EXISTS "service_role_all_admin_users" ON admin_users;
CREATE POLICY "service_role_all_admin_users" ON admin_users FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_users" ON users;
CREATE POLICY "service_role_all_users" ON users FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_plans" ON plans;
CREATE POLICY "service_role_all_plans" ON plans FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_licenses" ON licenses;
CREATE POLICY "service_role_all_licenses" ON licenses FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_activations" ON activations;
CREATE POLICY "service_role_all_activations" ON activations FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_events" ON license_events;
CREATE POLICY "service_role_all_events" ON license_events FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_settings" ON system_settings;
CREATE POLICY "service_role_all_settings" ON system_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_plugins" ON plugin_release_files;
CREATE POLICY "service_role_all_plugins" ON plugin_release_files FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 7.2 Public Read Access for Plans (Store Catalog / Pricing)
DROP POLICY IF EXISTS "public_read_plans" ON plans;
CREATE POLICY "public_read_plans" ON plans FOR SELECT TO anon, authenticated USING (true);

-- 7.3 Public Read for Plugin Release Metadata (Version Check)
DROP POLICY IF EXISTS "public_read_plugin_files" ON plugin_release_files;
CREATE POLICY "public_read_plugin_files" ON plugin_release_files FOR SELECT TO anon, authenticated USING (true);

-- ============================================================================
-- Step 8: Initial Seed Data
-- ============================================================================

-- 8.1 Commercial Pricing Plans (Trial Plan Removed per request)
INSERT INTO plans (id, name, price, inr_price, currency, billing, duration, max_activations, license_type, popular, badge, description, features)
VALUES
(
  'onpc',
  'onPC Programmer Solo',
  49.00,
  4100.00,
  'USD',
  'per year',
  '1 Year',
  1,
  'ANNUAL',
  false,
  NULL,
  'Ideal for freelance lighting programmers using grandMA3 onPC for prep, previz, and shows.',
  '[
    "1 grandMA3 onPC or Console seat",
    "Full gapless & offset fixture auto-patching",
    "Multi-instance LED bar & strobe engine",
    "7-Day offline grace period at gigs",
    "Free software updates for 12 months",
    "Email support with 24h turnaround"
  ]'::jsonb
),
(
  'touring',
  'Touring Pro Perpetual',
  129.00,
  10800.00,
  'USD',
  'lifetime',
  'Perpetual',
  3,
  'PERPETUAL',
  true,
  'MOST POPULAR',
  'The industry favorite for touring designers. Covers FOH Console, Backup Console, and Previz onPC.',
  '[
    "3 grandMA3 Console seats (Main + Backup + onPC)",
    "Perpetual lifetime license (Never expires)",
    "7-Day offline token cache (No internet required at gig)",
    "Self-service seat transfer & console deactivation",
    "Includes Standalone XML + Lua modular files",
    "Priority touring support hotline & ticket system"
  ]'::jsonb
),
(
  'enterprise',
  'Production House Master',
  299.00,
  25000.00,
  'USD',
  'lifetime',
  'Perpetual',
  10,
  'ENTERPRISE',
  false,
  'STUDIO & RENTAL',
  'Designed for lighting rental houses, studios, venues, and festival staging fleets.',
  '[
    "10 grandMA3 Console seats across your fleet",
    "Perpetual lifetime license with multi-desk sync",
    "Full central license management portal",
    "Dedicated 24/7 emergency touring phone support",
    "Custom fixture profile & macro consultation",
    "Multi-user invoice & company tax receipt"
  ]'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price = EXCLUDED.price,
  inr_price = EXCLUDED.inr_price,
  max_activations = EXCLUDED.max_activations,
  license_type = EXCLUDED.license_type,
  popular = EXCLUDED.popular,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  features = EXCLUDED.features,
  updated_at = timezone('utc'::text, now());

-- 8.2 Default Admin Users (Password: AdminPass2026!)
-- Hash generated via SHA-256 for admin_users: 'c4ca4238a0b923820dcc509a6f75849b...'
INSERT INTO admin_users (id, email, password_hash, name, role)
VALUES
(
  'admin-user-001',
  'admin@sspatchpro.com',
  encode(digest('AdminPass2026!', 'sha256'), 'hex'),
  'System Administrator',
  'SUPER_ADMIN'
),
(
  'admin-anshu-001',
  'anshuav2000@gmail.com',
  encode(digest('AdminPass2026!', 'sha256'), 'hex'),
  'Anshu (Administrator)',
  'SUPER_ADMIN'
)
ON CONFLICT (email) DO NOTHING;

-- 8.3 Customer Portal & Admin Accounts
-- Password for demo accounts: AdminPass2026! (for admins) or UserPass2026!
INSERT INTO users (id, email, password_hash, salt, name, company, role, created_at, last_login_at)
VALUES
(
  'admin-user-001',
  'admin@sspatchpro.com',
  '79c8d55c7980594f836480b00192e21de6d5733e144a6f8b9dfd10a41f874528ec802772594a29a43a017eecae7d0dcde7cceebfb0c1597f8c0529d20c2d33ce',
  'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  'System Administrator',
  'SSPatch Pro Systems',
  'ADMIN',
  timezone('utc'::text, now()) - INTERVAL '60 days',
  timezone('utc'::text, now())
),
(
  'admin-anshu-001',
  'anshuav2000@gmail.com',
  '79c8d55c7980594f836480b00192e21de6d5733e144a6f8b9dfd10a41f874528ec802772594a29a43a017eecae7d0dcde7cceebfb0c1597f8c0529d20c2d33ce',
  'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  'Anshu (Administrator)',
  'SSPatch Pro Lead',
  'ADMIN',
  timezone('utc'::text, now()) - INTERVAL '60 days',
  timezone('utc'::text, now())
),
(
  'user-sarah-001',
  'sarah@skynet-lighting.com',
  '79c8d55c7980594f836480b00192e21de6d5733e144a6f8b9dfd10a41f874528ec802772594a29a43a017eecae7d0dcde7cceebfb0c1597f8c0529d20c2d33ce',
  'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  'Sarah Connor',
  'Skynet Lighting & FX',
  'USER',
  timezone('utc'::text, now()) - INTERVAL '30 days',
  timezone('utc'::text, now())
),
(
  'user-alex-002',
  'programmer@lighting.net',
  '79c8d55c7980594f836480b00192e21de6d5733e144a6f8b9dfd10a41f874528ec802772594a29a43a017eecae7d0dcde7cceebfb0c1597f8c0529d20c2d33ce',
  'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  'Alex Rivera',
  'Freelance Programmer',
  'USER',
  timezone('utc'::text, now()) - INTERVAL '15 days',
  timezone('utc'::text, now())
)
ON CONFLICT (email) DO NOTHING;

-- 8.4 Production & Test Licenses
-- Pre-computed SHA-256 Hashes for standard grandMA3 keys:
-- Key: 'SSP-7K4P-X92M-8QZT-4R7N' -> SHA-256: encode(digest('SSP-7K4P-X92M-8QZT-4R7N', 'sha256'), 'hex')
-- Key: 'SSP-PERP-MA3P-9921-PRO1' -> SHA-256: encode(digest('SSP-PERP-MA3P-9921-PRO1', 'sha256'), 'hex')
-- Key: 'SSP-FEST-DEMO-2026-LIVE' -> SHA-256: encode(digest('SSP-FEST-DEMO-2026-LIVE', 'sha256'), 'hex')
-- Key: 'SSP-EXPR-PAST-1002-OLD1' -> SHA-256: encode(digest('SSP-EXPR-PAST-1002-OLD1', 'sha256'), 'hex')
INSERT INTO licenses (
  id,
  license_key_hash,
  license_key_last4,
  product,
  license_type,
  status,
  customer_name,
  customer_email,
  max_activations,
  activation_count,
  starts_at,
  expires_at,
  created_at,
  notes
)
VALUES
(
  'lic-sarah-001',
  encode(digest('SSP-7K4P-X92M-8QZT-4R7N', 'sha256'), 'hex'),
  '4R7N',
  'SSPATCH_PRO',
  'ANNUAL',
  'ACTIVE',
  'Sarah Connor',
  'sarah@skynet-lighting.com',
  3,
  1,
  timezone('utc'::text, now()) - INTERVAL '30 days',
  timezone('utc'::text, now()) + INTERVAL '335 days',
  timezone('utc'::text, now()) - INTERVAL '30 days',
  'Production Tour License - European Arena Rig'
),
(
  'lic-marcus-002',
  encode(digest('SSP-PERP-MA3P-9921-PRO1', 'sha256'), 'hex'),
  'PRO1',
  'SSPATCH_PRO',
  'PERPETUAL',
  'ACTIVE',
  'Marcus Vance',
  'marcus.vance@lxproductions.co.uk',
  5,
  1,
  timezone('utc'::text, now()) - INTERVAL '60 days',
  NULL, -- Never expires
  timezone('utc'::text, now()) - INTERVAL '60 days',
  'Enterprise Studio Master Key - FOH Main & Prev Desk'
),
(
  'lic-alex-003',
  encode(digest('SSP-FEST-DEMO-2026-LIVE', 'sha256'), 'hex'),
  'LIVE',
  'SSPATCH_PRO',
  'ANNUAL',
  'ACTIVE',
  'Alex Rivera',
  'alex.r@festivalstage.de',
  1,
  0,
  timezone('utc'::text, now()) - INTERVAL '5 days',
  timezone('utc'::text, now()) + INTERVAL '360 days',
  timezone('utc'::text, now()) - INTERVAL '5 days',
  'Annual Festival Stage License'
),
(
  'lic-expired-004',
  encode(digest('SSP-EXPR-PAST-1002-OLD1', 'sha256'), 'hex'),
  'OLD1',
  'SSPATCH_PRO',
  'MONTHLY',
  'EXPIRED',
  'Old Touring Rig',
  'tour@legacyevents.com',
  2,
  0,
  timezone('utc'::text, now()) - INTERVAL '40 days',
  timezone('utc'::text, now()) - INTERVAL '10 days',
  timezone('utc'::text, now()) - INTERVAL '40 days',
  'Expired 10 days ago for testing renewal notifications'
)
ON CONFLICT (license_key_hash) DO NOTHING;

-- 8.5 Test Activations (grandMA3 Console Desks)
INSERT INTO activations (
  id,
  license_id,
  device_id,
  device_name,
  grandma_version,
  plugin_version,
  activated_at,
  last_seen_at,
  status,
  ip_address,
  metadata
)
VALUES
(
  'act-sarah-desk1',
  'lic-sarah-001',
  'GMA3-FULLSIZE-DESK-FOH1',
  'FOH Desk 1 - Arena Main',
  '2.3.2.0',
  '1.2.0',
  timezone('utc'::text, now()) - INTERVAL '28 days',
  timezone('utc'::text, now()) - INTERVAL '2 hours',
  'ACTIVE',
  '192.168.1.100',
  '{"deskModel": "grandMA3 Fullsize", "hostOS": "Linux RT", "session": 1}'::jsonb
),
(
  'act-marcus-previz',
  'lic-marcus-002',
  'GMA3-ONPC-MACBOOK-STUDIO',
  'Marcus M2 Max onPC Previz',
  '2.3.2.0',
  '1.2.0',
  timezone('utc'::text, now()) - INTERVAL '45 days',
  timezone('utc'::text, now()) - INTERVAL '1 day',
  'ACTIVE',
  '10.0.4.15',
  '{"deskModel": "grandMA3 onPC", "hostOS": "macOS Sonoma", "screenCount": 3}'::jsonb
)
ON CONFLICT (license_id, device_id) DO NOTHING;

-- 8.6 Initial License Audit Events
INSERT INTO license_events (id, license_id, activation_id, event, timestamp, ip, metadata)
VALUES
(
  'evt-init-001',
  'lic-sarah-001',
  NULL,
  'LICENSE_CREATED',
  timezone('utc'::text, now()) - INTERVAL '30 days',
  '127.0.0.1',
  '{"note": "Initial purchase through checkout portal", "plan": "touring"}'::jsonb
),
(
  'evt-init-002',
  'lic-sarah-001',
  'act-sarah-desk1',
  'ACTIVATION_SUCCESS',
  timezone('utc'::text, now()) - INTERVAL '28 days',
  '192.168.1.100',
  '{"deviceId": "GMA3-FULLSIZE-DESK-FOH1", "deviceName": "FOH Desk 1 - Arena Main"}'::jsonb
),
(
  'evt-init-003',
  'lic-sarah-001',
  'act-sarah-desk1',
  'VALIDATION_SUCCESS',
  timezone('utc'::text, now()) - INTERVAL '2 hours',
  '192.168.1.100',
  '{"grandmaVersion": "2.3.2.0", "result": "VALID"}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 8.7 Initial System Settings
INSERT INTO system_settings (key, value)
VALUES
(
  'payment_gateway',
  '{
    "razorpayKeyId": "rzp_test_SSPatchPro2026",
    "razorpayKeySecret": "sspatch_pro_rzp_secret_key_mock_9921",
    "razorpayMode": "test",
    "currency": "USD",
    "offlineGracePeriodDays": 7
  }'::jsonb
),
(
  'system_metadata',
  '{
    "productName": "SSPatch Pro",
    "version": "1.2.0",
    "targetMA3Version": "2.3.2.0",
    "docsUrl": "https://sspatchpro.com/docs"
  }'::jsonb
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = timezone('utc'::text, now());

-- ============================================================================
-- Step 9: Post-Execution Summary Verification Query
-- ============================================================================
SELECT 
  'admin_users' AS table_name, count(*) AS row_count FROM admin_users
UNION ALL
SELECT 
  'users' AS table_name, count(*) AS row_count FROM users
UNION ALL
SELECT 
  'plans' AS table_name, count(*) AS row_count FROM plans
UNION ALL
SELECT 
  'licenses' AS table_name, count(*) AS row_count FROM licenses
UNION ALL
SELECT 
  'activations' AS table_name, count(*) AS row_count FROM activations
UNION ALL
SELECT 
  'license_events' AS table_name, count(*) AS row_count FROM license_events
UNION ALL
SELECT 
  'system_settings' AS table_name, count(*) AS row_count FROM system_settings
ORDER BY table_name;
