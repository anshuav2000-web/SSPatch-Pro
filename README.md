# SSPatch Pro — grandMA3 Commercial Plugin & Licensing System

**SSPatch Pro** is a high-performance fixture patching utility and enterprise-grade licensing management platform designed specifically for **grandMA3** consoles and onPC workstations.

---

## 🌟 Key Features

1. **Original Patching Algorithm Preserved**:
   - Fixture hierarchy traversal with recursive FID discovery.
   - Duplicate elimination and ascending numerical sorting.
   - Fixture ID concatenation (`101 Thru 105`) and execution of `Patch Fixture <FID> "<Universe>.<Address>"`.

2. **Cryptographically Secure Licensing Architecture**:
   - 24-character structured keys: `SSP-XXXX-XXXX-XXXX-XXXX`.
   - Server-side salted SHA-256 key hashing (zero plaintext storage).
   - Signed JSON Web Tokens (JWT) with HMAC-SHA256 signature and hardware station binding.
   - Multi-tier support: `TRIAL (7D)`, `MONTHLY`, `ANNUAL`, `PERPETUAL`, `STUDIO (5)`, `ENTERPRISE (10)`.

3. **Offline Grace Mode (7 Days)**:
   - Full offline resilience for arena, stadium, and tour production environments where consoles lack internet access.
   - Cryptographic offline token validation directly within the grandMA3 Lua runtime.

4. **Production Server & Administration Dashboard**:
   - Node.js & Express REST API with full CORS, rate limiting, and input validation.
   - Real-time KPI metrics, search, filtering, and single-click device resets.
   - Customer Self-Service Portal for machine transfers and downloads.
   - Built-in interactive **grandMA3 Console Simulator** for real-time testing.

---

## 📁 Repository Structure

```
.
├── plugin/
│   ├── SSPatchPro.xml           # grandMA3 Plugin XML Import File
│   ├── SSPatchPro.lua           # Bundled Lua Engine
│   └── src/
│       ├── utils.lua            # String formatting, FID range builder
│       ├── storage.lua          # grandMA3 UserVars persistent cache
│       ├── license.lua          # Token validation & offline grace checks
│       ├── activation.lua       # Network HTTPS curl activation client
│       ├── patch.lua            # Fixture selection traversal & patcher
│       ├── ui.lua               # Native grandMA3 MessageBox & Input UI
│       └── main.lua             # Plugin lifecycle entry point
├── server/
│   ├── src/
│   │   ├── config.ts            # Configuration & environment loader
│   │   ├── db/store.ts          # Persistence layer & seed database
│   │   ├── services/            # Token, License, and Activation services
│   │   ├── middleware/          # Rate limiting and admin auth
│   │   └── routes/              # /activate, /validate, /admin, /portal
│   └── prisma/
│       └── schema.prisma        # PostgreSQL production schema
├── src/                         # React Admin Dashboard & MA3 Simulator
├── docs/                        # Comprehensive Architecture, API & Setup Guides
├── Dockerfile                   # Multi-stage production container
└── docker-compose.yml           # Full API + PostgreSQL stack
```

---

## 🚀 Quick Start

### 1. Run Development Server
```bash
npm run dev
```

### 2. Run Automated Test Suite
```bash
npm run test
```

### 3. Production Build
```bash
npm run build
npm run start
```
