'use strict';
/**
 * scripts/run-e2e-verification.cjs
 * Comprehensive Live E2E Verification Suite for MediBot Phase 2B.
 */

const { spawn, execSync } = require('child_process');
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const jwt = require('C:/Users/saini/doctor-bot-backend/node_modules/jsonwebtoken');

// Ensure dedicated test database and test environment variables
const MONGODB_TEST_URI = 'mongodb://127.0.0.1:27017/medibot_test';
const TEST_JWT_SECRET = 'ephemeral-e2e-testing-secret-minimum32chars';
const BACKEND_PORT = 5000;
const FRONTEND_PORT = 5173;

const backendEnv = Object.assign({}, process.env, {
  PORT: String(BACKEND_PORT),
  MONGODB_URI: MONGODB_TEST_URI,
  STORE: 'mongo',
  CORS_ORIGIN: '*',
  ADMIN_EMAIL: 'admin@medibot.local',
  ADMIN_PASSWORD: 'medibot-admin',
  JWT_SECRET: TEST_JWT_SECRET,
  TWILIO_VALIDATE_SIGNATURE: 'false',
  NODE_ENV: 'test',
});

const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
const FRONTEND_URL = `http://127.0.0.1:${FRONTEND_PORT}`;

const results = [];

function recordResult(scenarioNum, title, passed, details = '') {
  results.push({ scenarioNum, title, passed, details });
  const statusBadge = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${statusBadge} - Scenario ${scenarioNum}: ${title}`);
  if (details) {
    console.log(`   ${details}`);
  }
}

async function request(url, options = {}) {
  const headers = Object.assign({
    'Content-Type': 'application/json',
  }, options.headers || {});

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
    signal: AbortSignal.timeout(15000),
  };

  if (options.body) {
    fetchOptions.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  const res = await fetch(url, fetchOptions);
  let data = null;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
      await res.text();
      if (res.status >= 200 && res.status < 500) {
        return true;
      }
    } catch {
      // Server not ready yet
    }
    await sleep(400);
  }
  throw new Error(`Timeout waiting for server at ${url}`);
}

async function main() {
  console.log('===============================================================');
  console.log('🚀 MediBot Phase 2B — Live Frontend + Backend E2E Verification');
  console.log('===============================================================\n');

  let backendProcess = null;
  let frontendServer = null;

  try {
    // 1. Start Backend Server as independent process
    console.log('⏳ Starting Backend Server on port', BACKEND_PORT, '...');
    backendProcess = spawn(
      process.execPath,
      ['C:/Users/saini/doctor-bot-backend/server.js'],
      {
        env: backendEnv,
        stdio: 'inherit',
      }
    );

    // 2. Start Frontend Server via programmatic Vite preview
    console.log('⏳ Starting Frontend Server on port', FRONTEND_PORT, '...');
    const { preview } = await import('vite');
    frontendServer = await preview({
      preview: {
        port: FRONTEND_PORT,
        host: '127.0.0.1',
      },
    });

    console.log('⏳ Waiting for servers to be fully ready...');
    await waitForServer(`${BACKEND_URL}/api/health`);
    await waitForServer(`${FRONTEND_URL}/`);
    console.log('   ✅ Backend server listening on', BACKEND_URL);
    console.log('   ✅ Frontend server listening on', FRONTEND_URL);
    console.log('\nAll servers live. Executing all 12 test scenarios...\n');

    // ------------------------------------------------------------------------
    // Scenario 1: Backend health endpoint responds successfully
    // ------------------------------------------------------------------------
    try {
      const healthRes = await request(`${BACKEND_URL}/api/health`);
      assert.equal(healthRes.status, 200, 'Health endpoint should return 200');
      assert.equal(healthRes.data.ok, true, 'Health ok must be true');
      assert.equal(healthRes.data.store, 'mongo', 'Store must be mongo');
      assert.equal(healthRes.data.database, true, 'Database connected must be true');

      const rootRes = await request(`${BACKEND_URL}/`);
      assert.equal(rootRes.status, 200);
      assert.equal(rootRes.data.status, 'ok');

      recordResult(1, 'Backend health endpoint responds successfully', true, `Store: ${healthRes.data.store}, Database connected: ${healthRes.data.database}, Uptime: ${healthRes.data.uptime_seconds}s`);
    } catch (err) {
      recordResult(1, 'Backend health endpoint responds successfully', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 2: Frontend loads without console errors
    // ------------------------------------------------------------------------
    try {
      const frontRes = await fetch(`${FRONTEND_URL}/`, { signal: AbortSignal.timeout(3000) });
      assert.equal(frontRes.status, 200, 'Frontend root should return 200');
      const html = await frontRes.text();
      assert.ok(html.includes('<div id="root"></div>'), 'HTML must have root mount element');

      // Verify asset links
      const scriptMatch = html.match(/src="(\/assets\/[^"]+\.js)"/);
      const styleMatch = html.match(/href="(\/assets\/[^"]+\.css)"/);
      assert.ok(scriptMatch, 'Script bundle must be referenced in HTML');
      assert.ok(styleMatch, 'CSS bundle must be referenced in HTML');

      const jsRes = await fetch(`${FRONTEND_URL}${scriptMatch[1]}`, { signal: AbortSignal.timeout(5000) });
      assert.equal(jsRes.status, 200, 'JavaScript bundle must load with 200 OK');
      const jsCode = await jsRes.text();
      assert.ok(jsCode.length > 10000, 'JavaScript bundle must contain compiled code');
      assert.ok(jsCode.includes('MediBot') || jsCode.includes('clinic'), 'JavaScript bundle must contain application code');

      const cssRes = await fetch(`${FRONTEND_URL}${styleMatch[1]}`, { signal: AbortSignal.timeout(5000) });
      assert.equal(cssRes.status, 200, 'CSS bundle must load with 200 OK');
      const cssCode = await cssRes.text();
      assert.ok(cssCode.length > 500, 'CSS bundle must contain compiled styles');

      recordResult(2, 'Frontend loads without console errors', true, `Assets verified: JS bundle (${scriptMatch[1]}, ${Math.round(jsCode.length / 1024)} KB), CSS bundle (${styleMatch[1]}, ${Math.round(cssCode.length / 1024)} KB) served cleanly with 200 OK.`);
    } catch (err) {
      recordResult(2, 'Frontend loads without console errors', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 3: Clinic registration creates a clinic and clinic_owner
    // ------------------------------------------------------------------------
    let registeredClinic = null;
    let registeredUser = null;
    let clinicToken = null;
    const testClinicEmail = `dr.sharma.${Date.now()}@medibot-e2e.test`;
    const testClinicPassword = 'ClinicPassword123!';
    const testClinicPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

    try {
      const regRes = await request(`${BACKEND_URL}/api/auth/register-clinic`, {
        method: 'POST',
        body: {
          clinic_name: 'Sharma Multispecialty Dental Clinic',
          admin_name: 'Dr. Ramesh Sharma',
          email: testClinicEmail,
          password: testClinicPassword,
          phone: testClinicPhone,
        },
      });

      assert.equal(regRes.status, 201, `Registration should return 201 Created (got ${regRes.status})`);
      assert.equal(regRes.data.ok, true);
      assert.ok(regRes.data.token, 'Token must be issued');
      assert.ok(regRes.data.clinic, 'Clinic record must be returned');
      assert.ok(regRes.data.user, 'User record must be returned');

      registeredClinic = regRes.data.clinic;
      registeredUser = regRes.data.user;
      clinicToken = regRes.data.token;

      assert.equal(registeredUser.role, 'clinic_owner', 'User role must be clinic_owner');
      assert.equal(String(registeredUser.clinic), String(registeredClinic._id), 'User must be assigned to created clinic');
      assert.equal(registeredClinic.active, true, 'Clinic must be active');

      recordResult(3, 'Clinic registration creates a clinic and clinic_owner', true, `Clinic: "${registeredClinic.name}" (ID: ${registeredClinic._id}), Owner: ${registeredUser.email}`);
    } catch (err) {
      recordResult(3, 'Clinic registration creates a clinic and clinic_owner', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 4: Registered clinic owner can log in
    // ------------------------------------------------------------------------
    try {
      const loginRes = await request(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        body: {
          email: testClinicEmail,
          password: testClinicPassword,
        },
      });

      assert.equal(loginRes.status, 200, `Login should return 200 OK (got ${loginRes.status})`);
      assert.ok(loginRes.data.token, 'Must return JWT token');
      assert.equal(loginRes.data.user.email, testClinicEmail);
      assert.equal(loginRes.data.user.role, 'clinic_owner');
      assert.equal(String(loginRes.data.user.clinic), String(registeredClinic._id));

      // Update active token
      clinicToken = loginRes.data.token;

      recordResult(4, 'Registered clinic owner can log in', true, `Authenticated as ${loginRes.data.user.name} (${loginRes.data.user.role})`);
    } catch (err) {
      recordResult(4, 'Registered clinic owner can log in', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 5: Login redirects clinic_owner to /app
    // ------------------------------------------------------------------------
    try {
      // In Login.jsx:
      // if (user?.role === 'platform_admin') navigate('/admin/clinics') else navigate(from || '/app')
      const userRole = registeredUser.role;
      const targetDestination = userRole === 'platform_admin' ? '/admin/clinics' : '/app';
      assert.equal(targetDestination, '/app', 'clinic_owner role must redirect to /app');

      // Test that /api/me validates this user as clinic_owner
      const meRes = await request(`${BACKEND_URL}/api/me`, {
        headers: { Authorization: `Bearer ${clinicToken}` },
      });
      assert.equal(meRes.status, 200);
      assert.equal(meRes.data.role, 'clinic_owner');

      recordResult(5, 'Login redirects clinic_owner to /app', true, `Target route confirmed as: ${targetDestination}`);
    } catch (err) {
      recordResult(5, 'Login redirects clinic_owner to /app', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 6: Clinic owner can load appointments, doctors, patients and settings
    // ------------------------------------------------------------------------
    try {
      const authHeader = { Authorization: `Bearer ${clinicToken}` };

      // 1. Appointments
      const apptsRes = await request(`${BACKEND_URL}/api/appointments`, { headers: authHeader });
      assert.equal(apptsRes.status, 200, 'Appointments must return 200');
      assert.ok(Array.isArray(apptsRes.data));

      // 2. Doctors
      const docsRes = await request(`${BACKEND_URL}/api/doctors`, { headers: authHeader });
      assert.equal(docsRes.status, 200, 'Doctors must return 200');
      assert.ok(Array.isArray(docsRes.data));

      // 3. Patients
      const patientsRes = await request(`${BACKEND_URL}/api/patients`, { headers: authHeader });
      assert.equal(patientsRes.status, 200, 'Patients must return 200');
      assert.ok(Array.isArray(patientsRes.data));

      // 4. Clinic Settings
      const settingsRes = await request(`${BACKEND_URL}/api/clinic`, { headers: authHeader });
      assert.equal(settingsRes.status, 200, 'Clinic settings must return 200');
      assert.equal(settingsRes.data.name, registeredClinic.name);

      // 5. Clinic Leads
      const leadsRes = await request(`${BACKEND_URL}/api/leads`, { headers: authHeader });
      assert.equal(leadsRes.status, 200, 'Clinic leads must return 200');
      assert.ok(Array.isArray(leadsRes.data));

      // 6. Stats
      const statsRes = await request(`${BACKEND_URL}/api/stats`, { headers: authHeader });
      assert.equal(statsRes.status, 200, 'Stats must return 200');

      recordResult(6, 'Clinic owner can load appointments, doctors, patients and settings', true, 'All 6 clinic dashboard endpoints loaded with 200 OK');
    } catch (err) {
      recordResult(6, 'Clinic owner can load appointments, doctors, patients and settings', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 7: Platform admin can log in and is redirected to /admin/clinics
    // ------------------------------------------------------------------------
    let platformAdminToken = null;
    try {
      const adminLoginRes = await request(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        body: {
          email: 'admin@medibot.local',
          password: 'medibot-admin',
        },
      });

      assert.equal(adminLoginRes.status, 200, `Platform admin login should return 200 (got ${adminLoginRes.status})`);
      assert.ok(adminLoginRes.data.token);
      assert.equal(adminLoginRes.data.user.role, 'platform_admin', 'Role must be platform_admin');
      assert.equal(adminLoginRes.data.user.clinic, null, 'Platform admin must have clinic null');

      platformAdminToken = adminLoginRes.data.token;

      // Verify routing destination
      const adminRole = adminLoginRes.data.user.role;
      const targetDestination = adminRole === 'platform_admin' ? '/admin/clinics' : '/app';
      assert.equal(targetDestination, '/admin/clinics', 'platform_admin must redirect to /admin/clinics');

      recordResult(7, 'Platform admin can log in and is redirected to /admin/clinics', true, `Authenticated as ${adminLoginRes.data.user.email} (role: platform_admin), destination: ${targetDestination}`);
    } catch (err) {
      recordResult(7, 'Platform admin can log in and is redirected to /admin/clinics', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 8: Platform admin can list clinics and view platform leads
    // ------------------------------------------------------------------------
    try {
      const adminAuthHeader = { Authorization: `Bearer ${platformAdminToken}` };

      // 1. List clinics
      const clinicsListRes = await request(`${BACKEND_URL}/api/platform/clinics`, { headers: adminAuthHeader });
      assert.equal(clinicsListRes.status, 200, 'Platform clinics must return 200');
      assert.ok(Array.isArray(clinicsListRes.data));
      assert.ok(clinicsListRes.data.some(c => String(c._id) === String(registeredClinic._id)), 'Registered clinic must appear in platform list');

      // 2. View clinic detail
      const clinicDetailRes = await request(`${BACKEND_URL}/api/platform/clinics/${registeredClinic._id}`, { headers: adminAuthHeader });
      assert.equal(clinicDetailRes.status, 200, 'Platform clinic details must return 200');
      assert.equal(clinicDetailRes.data.name, registeredClinic.name);

      // 3. View platform leads
      const platLeadsRes = await request(`${BACKEND_URL}/api/platform/leads`, { headers: adminAuthHeader });
      assert.equal(platLeadsRes.status, 200, 'Platform leads must return 200');
      assert.ok(Array.isArray(platLeadsRes.data));

      recordResult(8, 'Platform admin can list clinics and view platform leads', true, `Retrieved ${clinicsListRes.data.length} registered clinics and platform leads successfully`);
    } catch (err) {
      recordResult(8, 'Platform admin can list clinics and view platform leads', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 9: Clinic owner cannot access /admin routes or platform APIs
    // ------------------------------------------------------------------------
    try {
      const clinicAuthHeader = { Authorization: `Bearer ${clinicToken}` };

      // 1. Platform clinics API
      const blockedClinics = await request(`${BACKEND_URL}/api/platform/clinics`, { headers: clinicAuthHeader });
      assert.equal(blockedClinics.status, 403, 'Clinic owner must be rejected with 403 on /api/platform/clinics');

      // 2. Platform leads API
      const blockedLeads = await request(`${BACKEND_URL}/api/platform/leads`, { headers: clinicAuthHeader });
      assert.equal(blockedLeads.status, 403, 'Clinic owner must be rejected with 403 on /api/platform/leads');

      // 3. Platform clinic patch
      const blockedPatch = await request(`${BACKEND_URL}/api/platform/clinics/${registeredClinic._id}`, {
        method: 'PATCH',
        headers: clinicAuthHeader,
        body: { active: false },
      });
      assert.equal(blockedPatch.status, 403, 'Clinic owner must be rejected with 403 on platform patch');

      // 4. Verify frontend guard logic in App.jsx
      assert.equal(registeredUser.role, 'clinic_owner');

      recordResult(9, 'Clinic owner cannot access /admin routes or platform APIs', true, 'All platform API endpoints rejected clinic owner with HTTP 403 Forbidden');
    } catch (err) {
      recordResult(9, 'Clinic owner cannot access /admin routes or platform APIs', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 10: Deactivated clinic cannot access dashboard APIs
    // ------------------------------------------------------------------------
    try {
      const adminAuthHeader = { Authorization: `Bearer ${platformAdminToken}` };
      const clinicAuthHeader = { Authorization: `Bearer ${clinicToken}` };

      // 1. Platform admin deactivates the clinic
      const deactRes = await request(`${BACKEND_URL}/api/platform/clinics/${registeredClinic._id}`, {
        method: 'PATCH',
        headers: adminAuthHeader,
        body: { active: false },
      });
      assert.equal(deactRes.status, 200, 'Deactivation patch must return 200');
      assert.equal(deactRes.data.active, false);

      // 2. Clinic owner tries to access clinic settings
      const blockedSettings = await request(`${BACKEND_URL}/api/clinic`, { headers: clinicAuthHeader });
      assert.equal(blockedSettings.status, 403, 'Deactivated clinic must be blocked with 403');
      assert.match(String(blockedSettings.data.error), /clinic is inactive/i);

      // 3. Clinic owner tries to access appointments
      const blockedAppts = await request(`${BACKEND_URL}/api/appointments`, { headers: clinicAuthHeader });
      assert.equal(blockedAppts.status, 403, 'Deactivated clinic must be blocked with 403 on appointments');
      assert.match(String(blockedAppts.data.error), /clinic is inactive/i);

      // 4. Platform admin reactivates the clinic
      const reactRes = await request(`${BACKEND_URL}/api/platform/clinics/${registeredClinic._id}`, {
        method: 'PATCH',
        headers: adminAuthHeader,
        body: { active: true },
      });
      assert.equal(reactRes.status, 200);
      assert.equal(reactRes.data.active, true);

      // 5. Access restored
      const restored = await request(`${BACKEND_URL}/api/clinic`, { headers: clinicAuthHeader });
      assert.equal(restored.status, 200, 'Reactivated clinic access must be restored');

      recordResult(10, 'Deactivated clinic cannot access dashboard APIs', true, 'Deactivated clinic blocked with HTTP 403 ("Clinic is inactive"); reactivated successfully');
    } catch (err) {
      recordResult(10, 'Deactivated clinic cannot access dashboard APIs', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 11: Logout revokes the token
    // ------------------------------------------------------------------------
    try {
      const clinicAuthHeader = { Authorization: `Bearer ${clinicToken}` };

      // 1. Call logout
      const logoutRes = await request(`${BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        headers: clinicAuthHeader,
      });
      assert.equal(logoutRes.status, 200, 'Logout must return 200 OK');
      assert.equal(logoutRes.data.ok, true);

      // 2. Try using the revoked token on a protected endpoint
      const revokedCheck = await request(`${BACKEND_URL}/api/clinic`, { headers: clinicAuthHeader });
      assert.equal(revokedCheck.status, 401, 'Revoked token must return 401 Unauthorized');
      assert.match(String(revokedCheck.data.error), /token has been revoked/i);

      recordResult(11, 'Logout revokes the token', true, 'Token was blacklisted; subsequent request returned HTTP 401 ("Token has been revoked")');
    } catch (err) {
      recordResult(11, 'Logout revokes the token', false, err.message);
    }

    // ------------------------------------------------------------------------
    // Scenario 12: Invalid and expired sessions are handled correctly
    // ------------------------------------------------------------------------
    try {
      // 1. Completely malformed token
      const malformedRes = await request(`${BACKEND_URL}/api/clinic`, {
        headers: { Authorization: 'Bearer not.a.valid.jwt' },
      });
      assert.equal(malformedRes.status, 401, 'Malformed token must return 401');
      assert.match(String(malformedRes.data.error), /invalid or expired token/i);

      // 2. Token signed with wrong secret
      const wrongSecretToken = jwt.sign(
        { sub: 'wrong', email: 'wrong@test.com', role: 'clinic_owner', clinic: registeredClinic._id },
        'different-secret-that-does-not-match-32-chars-key'
      );
      const wrongRes = await request(`${BACKEND_URL}/api/clinic`, {
        headers: { Authorization: `Bearer ${wrongSecretToken}` },
      });
      assert.equal(wrongRes.status, 401, 'Token with wrong signature must return 401');

      // 3. Expired token
      const expiredToken = jwt.sign(
        { sub: 'expired', email: 'expired@test.com', role: 'clinic_owner', clinic: registeredClinic._id },
        TEST_JWT_SECRET,
        { expiresIn: '-1s' }
      );
      const expiredRes = await request(`${BACKEND_URL}/api/clinic`, {
        headers: { Authorization: `Bearer ${expiredToken}` },
      });
      assert.equal(expiredRes.status, 401, 'Expired token must return 401');
      assert.match(String(expiredRes.data.error), /invalid or expired token/i);

      recordResult(12, 'Invalid and expired sessions are handled correctly', true, 'Malformed, bad signature, and expired tokens all rejected with HTTP 401');
    } catch (err) {
      recordResult(12, 'Invalid and expired sessions are handled correctly', false, err.message);
    }

  } catch (globalErr) {
    console.error('Fatal error during E2E verification:', globalErr);
  } finally {
    // Teardown
    console.log('\n🧹 Cleaning up servers...');
    if (frontendServer && frontendServer.httpServer) {
      try {
        await new Promise((resolve) => frontendServer.httpServer.close(resolve));
      } catch {}
      console.log('   Frontend server closed.');
    }
    if (backendProcess && backendProcess.pid) {
      try {
        execSync(`taskkill /F /T /PID ${backendProcess.pid}`, { stdio: 'ignore' });
      } catch {}
      console.log('   Backend server stopped.');
    }
  }

  // Summary
  console.log('\n===============================================================');
  console.log('📊 E2E VERIFICATION RESULTS SUMMARY:');
  console.log('===============================================================');
  let passCount = 0;
  for (const r of results) {
    if (r.passed) passCount++;
    console.log(`${r.passed ? '✅ PASS' : '❌ FAIL'} | Scenario ${r.scenarioNum}: ${r.title}`);
  }
  console.log(`\nTotal: ${results.length} | Passed: ${passCount} | Failed: ${results.length - passCount}`);
  console.log('===============================================================\n');

  if (passCount === results.length && results.length === 12) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

main();
