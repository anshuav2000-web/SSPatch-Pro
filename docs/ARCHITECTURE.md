# SSPatch Pro — Architecture Specification

## 1. System Overview

SSPatch Pro is a dual-tier commercial ecosystem built for grandMA3 lighting consoles and workstations:

1. **grandMA3 Native Lua Plugin (`SSPatchPro.xml`)**:
   - Runs directly on grandMA3 consoles (grandMA3 full-size, light, compact, onPC, grandMA3 Replay Unit).
   - Manages license activation, local persistent caching via `UserVars` and JSON, offline grace period evaluation, and execution of the core fixture patching algorithm: `Patch Fixture <FIDs> "<Universe>.<Address>"`.
   - Never embeds private keys or master database credentials.

2. **License Server & Administration Hub**:
   - High-throughput Node.js / TypeScript REST API.
   - Cryptographic JWT signing engine with hardware device binding.
   - Auditing subsystem capturing every lifecycle event (`ACTIVATION_SUCCESS`, `VALIDATION_FAILED`, `LICENSE_REVOKED`, etc.).
   - Multi-tenant Customer Portal for self-service machine transfers.
   - Full dark-theme SaaS administrative control panel.

---

## 2. High-Level Flow Diagram

```
grandMA3 Console / onPC                      SSPatch Pro License Server
┌────────────────────────┐                   ┌────────────────────────┐
│ 1. Operator runs plugin│                   │                        │
│ 2. Check local token   │                   │                        │
│ 3. If invalid, prompt: │                   │                        │
│    "SSP-XXXX-XXXX-..." │                   │                        │
│ 4. Send /activate ─────┼── HTTPS POST ────►│ 5. Validate Key Hash   │
│                        │                   │ 6. Check Max Devices   │
│                        │                   │ 7. Check Expiry/Revoke │
│                        │                   │ 8. Generate JWT Token  │
│ 9. Save Token locally ◄┼── Signed JWT ─────┼─ 9. Record Activation  │
│10. Show "ACTIVE ✓"     │                   │                        │
│11. Prompt Universe/Addr│                   │                        │
│12. Execute Patch Cmd   │                   │                        │
└────────────────────────┘                   └────────────────────────┘
```

---

## 3. Security Model

- **Asymmetric / Cryptographic Licensing**: Tokens are signed by the server. Even if the console is completely offline in an arena for up to 7 days, the plugin mathematically verifies the integrity and expiration of the signed token.
- **Device Fingerprinting**: Hardware and grandMA3 station attributes (`HostOS`, `Version`, `StationName`) are bound to the activation record.
- **Zero Raw Key Storage**: License keys are hashed using SHA-256 with 32-character random salts. Plaintext keys are displayed only once at creation time to the administrator.
