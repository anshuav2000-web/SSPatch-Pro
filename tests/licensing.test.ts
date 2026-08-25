import { LicenseService } from '../server/src/services/license.service.js';
import { ActivationService } from '../server/src/services/activation.service.js';
import { TokenService } from '../server/src/services/token.service.js';
import { db } from '../server/src/db/store.js';

console.log('--- STARTING SSPATCH PRO TEST SUITE ---');

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string) {
  if (condition) {
    console.log(`✓ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`✗ FAIL: ${testName}`);
    failed++;
  }
}

// TEST 1: License Key Format & Generation
const { license, rawKey } = LicenseService.createLicense({
  customerName: 'Test Theatre LX',
  customerEmail: 'test@theatre.org',
  licenseType: 'ANNUAL',
  maxActivations: 2,
  durationDays: 365,
});

assert(rawKey.startsWith('SSP-'), 'License key has SSP- prefix');
assert(rawKey.length === 23, 'License key has 23 chars (SSP-XXXX-XXXX-XXXX-XXXX)');
assert(license.licenseKeyLast4 === rawKey.slice(-4), 'Last 4 digits matched correctly');
assert(license.status === 'ACTIVE', 'License status is ACTIVE');

// TEST 2: Device Activation & Binding
const act1 = ActivationService.activate({
  licenseKey: rawKey,
  deviceId: 'GMA3-CONSOLE-DESK-01',
  deviceName: 'Desk 1 Fullsize',
  pluginVersion: '1.0.0',
  grandMA3Version: '2.3.2.0',
  ipAddress: '192.168.1.100',
});

assert(act1.success === true, 'First device activation succeeds');
assert(!!act1.token, 'Activation token generated');

// TEST 3: Second Device Activation
const act2 = ActivationService.activate({
  licenseKey: rawKey,
  deviceId: 'GMA3-CONSOLE-DESK-02',
  deviceName: 'Desk 2 Backup',
  pluginVersion: '1.0.0',
  grandMA3Version: '2.3.2.0',
  ipAddress: '192.168.1.101',
});

assert(act2.success === true, 'Second device activation succeeds (2/2 seats)');

// TEST 4: Max Activation Limit Enforcement
const act3 = ActivationService.activate({
  licenseKey: rawKey,
  deviceId: 'GMA3-CONSOLE-DESK-03',
  deviceName: 'Desk 3 Overlimit',
  pluginVersion: '1.0.0',
  grandMA3Version: '2.3.2.0',
  ipAddress: '192.168.1.102',
});

assert(act3.success === false, 'Third device fails due to activation seat limit');
assert(act3.code === 'ACTIVATION_LIMIT_REACHED', 'Correct error code returned for seat limit');

// TEST 5: Token Validation
const valResult = ActivationService.validate({
  licenseToken: act1.token!,
  deviceId: 'GMA3-CONSOLE-DESK-01',
});

assert(valResult.valid === true, 'Token validates successfully for registered device');

// TEST 6: Device Mismatch Prevention
const valMismatch = ActivationService.validate({
  licenseToken: act1.token!,
  deviceId: 'GMA3-ROGUE-DEVICE-SN666',
});

assert(valMismatch.valid === false, 'Token rejected when device ID does not match bound token');

// TEST 7: Deactivation & Seat Release
const deact = ActivationService.deactivate({
  deviceId: 'GMA3-CONSOLE-DESK-01',
  ipAddress: '192.168.1.100',
});

assert(deact.success === true, 'Device 1 deactivation succeeds');

// TEST 8: Re-activation into newly freed seat
const actRe = ActivationService.activate({
  licenseKey: rawKey,
  deviceId: 'GMA3-CONSOLE-DESK-03',
  deviceName: 'Desk 3 Now Allowed',
  pluginVersion: '1.0.0',
  grandMA3Version: '2.3.2.0',
  ipAddress: '192.168.1.102',
});

assert(actRe.success === true, 'Freed seat allows new device activation');

// Summary
console.log(`\n========================================`);
console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
}
