# SSPatch Pro — REST API Reference

Base URL: `https://license.yourdomain.com/api/v1`

---

## Public & Console Endpoints

### 1. Activate License
`POST /activate`

**Headers**: `Content-Type: application/json`

**Request Body**:
```json
{
  "licenseKey": "SSP-7K4P-X92M-8QZT-4R7N",
  "deviceId": "GMA3-CONSOLE-FULLSIZE-SN4892",
  "deviceName": "FOH grandMA3 Fullsize",
  "pluginVersion": "1.0.0",
  "grandMA3Version": "2.3.2.0"
}
```

**Success Response (200 OK)**:
```json
{
  "success": true,
  "status": "ACTIVE",
  "licenseType": "ANNUAL",
  "expiresAt": "2027-08-22T00:00:00.000Z",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "activationId": "act-1001",
  "customerName": "Sarah Connor",
  "message": "Console successfully activated!"
}
```

**Error Responses**:
- `400 Bad Request`: `{"success": false, "code": "ACTIVATION_LIMIT_REACHED", "message": "Activation limit reached (3/3 devices)."}`
- `404 Not Found`: `{"success": false, "code": "INVALID_LICENSE", "message": "License key was not found."}`
- `401 Unauthorized`: `{"success": false, "code": "LICENSE_REVOKED", "message": "License has been revoked."}`

---

### 2. Activate Trial
`POST /activate-trial`

**Request Body**:
```json
{
  "deviceId": "GMA3-DESKTOP-NODE-8800",
  "deviceName": "grandMA3 onPC",
  "pluginVersion": "1.0.0",
  "grandMA3Version": "2.3.2.0"
}
```

**Success Response (200 OK)**:
```json
{
  "success": true,
  "status": "ACTIVE",
  "licenseType": "TRIAL",
  "expiresAt": "2026-08-29T00:50:00.000Z",
  "token": "...",
  "licenseKey": "SSP-TRIL-...",
  "message": "Trial activated! Valid for 7 days."
}
```

---

### 3. Validate Token
`POST /validate`

**Request Body**:
```json
{
  "licenseToken": "eyJhbGci...",
  "deviceId": "GMA3-CONSOLE-FULLSIZE-SN4892",
  "pluginVersion": "1.0.0"
}
```

**Success Response (200 OK)**:
```json
{
  "valid": true,
  "status": "ACTIVE",
  "expiresAt": "2027-08-22T00:00:00.000Z",
  "licenseType": "ANNUAL",
  "message": "License validation successful."
}
```

---

### 4. Deactivate Device
`POST /deactivate`

**Request Body**:
```json
{
  "licenseToken": "eyJhbGci...",
  "deviceId": "GMA3-CONSOLE-FULLSIZE-SN4892"
}
```

---

## Admin Endpoints (Protected by Bearer / `X-Admin-Secret`)

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/admin/stats` | `GET` | Overall dashboard metrics & counts |
| `/admin/licenses` | `GET` | List all licenses with filtering & pagination |
| `/admin/licenses` | `POST` | Create a new commercial license |
| `/admin/licenses/:id` | `GET` | Get details and active devices for a license |
| `/admin/licenses/:id` | `PATCH` | Edit license properties (seats, expiry, notes) |
| `/admin/licenses/:id/revoke` | `POST` | Revoke license immediately |
| `/admin/licenses/:id/suspend` | `POST` | Suspend / toggle active status |
| `/admin/licenses/:id/reset-device` | `POST` | Reset all activated devices for a license |
| `/admin/activations` | `GET` | List all device activations across all customers |
| `/admin/events` | `GET` | List audit logs & security events |
