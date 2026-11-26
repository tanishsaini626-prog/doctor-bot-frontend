'use strict';
/**
 * scripts/test-lead-capture.cjs
 * Comprehensive verification of MediBot Phase 2C Marketing Website & Lead Capture.
 */

const { spawn, execSync } = require('child_process');
const assert = require('assert');

const TEST_PORT = 5002;
const BACKEND_URL = `http://127.0.0.1:${TEST_PORT}`;
const MONGODB_TEST_URI = 'mongodb://127.0.0.1:27017/medibot_test';
const TEST_JWT_SECRET = 'ephemeral-lead-testing-secret-minimum32chars';

const backendEnv = Object.assign({}, process.env, {
  PORT: String(TEST_PORT),
  MONGODB_URI: MONGODB_TEST_URI,
  STORE: 'mongo',
  CORS_ORIGIN: '*',
  ADMIN_EMAIL: 'admin@medibot.local',
  ADMIN_PASSWORD: 'medibot-admin',
  JWT_SECRET: TEST_JWT_SECRET,
  TWILIO_VALIDATE_SIGNATURE: 'false',
  NODE_ENV: 'test',
});

let ipCounter = 1;

async function request(url, options = {}) {
  ipCounter++;
  const headers = Object.assign({
    'Content-Type': 'application/json',
    'X-Forwarded-For': `10.20.30.${ipCounter}`,
  }, options.headers || {});

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
    signal: AbortSignal.timeout(10000),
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
      if (res.status >= 200 && res.status < 500) {
        return true;
      }
    } catch {}
    await sleep(400);
  }
  throw new Error(`Timeout waiting for backend server at ${url}`);
}

async function runLeadCaptureTests() {
  console.log('===============================================================');
  console.log('🎯 Testing MediBot Phase 2C Lead Capture & API Integration');
  console.log('===============================================================\n');

  let backendProcess = null;

  try {
    console.log('⏳ Starting Backend Server on port', TEST_PORT, '...');
    backendProcess = spawn(
      process.execPath,
      ['C:/Users/saini/doctor-bot-backend/server.js'],
      {
        env: backendEnv,
        stdio: 'inherit',
      }
    );

    await waitForServer(`${BACKEND_URL}/api/health`);
    console.log('✅ Backend server live on', BACKEND_URL, '\n');

    // 1. Submit Valid Lead
    console.log('1️⃣ Submitting valid demo request lead...');
    const uniqueEmail = `dr.anita.${Date.now()}@royheartclinic.in`;
    const leadPayload = {
      name: 'Dr. Anita Roy',
      clinic_name: 'Roy Heart & Dental Care Center',
      phone: '+91 98765 43210',
      email: uniqueEmail,
      message: 'We have 3 doctors and receive about 45 booking calls daily.',
      consent: true,
      source: 'landing',
    };

    const validRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: leadPayload,
    });

    assert.equal(validRes.status, 201, `Valid lead should return 201 Created (got ${validRes.status})`);
    assert.equal(validRes.data.ok, true);
    assert.ok(validRes.data.id, 'Returned lead ID must be present');
    console.log('   ✅ Valid lead created successfully with ID:', validRes.data.id);

    // 2. Test Input Validation Rejections
    console.log('\n2️⃣ Testing form validation rejections...');

    // 2a. Missing clinic name
    const noClinicRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: Object.assign({}, leadPayload, { clinic_name: '' }),
    });
    assert.equal(noClinicRes.status, 400, 'Missing clinic_name must return 400');
    assert.match(String(noClinicRes.data.error), /clinic name/i);
    console.log('   ✅ Rejected empty clinic name with HTTP 400');

    // 2b. Missing doctor name
    const noNameRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: Object.assign({}, leadPayload, { name: 'A' }),
    });
    assert.equal(noNameRes.status, 400, 'Short name must return 400');
    assert.match(String(noNameRes.data.error), /name/i);
    console.log('   ✅ Rejected short name (<2 chars) with HTTP 400');

    // 2c. Invalid phone
    const badPhoneRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: Object.assign({}, leadPayload, { phone: '123' }),
    });
    assert.equal(badPhoneRes.status, 400, 'Short phone must return 400');
    assert.match(String(badPhoneRes.data.error), /phone/i);
    console.log('   ✅ Rejected invalid phone (<7 digits) with HTTP 400');

    // 2d. Invalid email
    const badEmailRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: Object.assign({}, leadPayload, { email: 'not-an-email' }),
    });
    assert.equal(badEmailRes.status, 400, 'Malformed email must return 400');
    assert.match(String(badEmailRes.data.error), /email/i);
    console.log('   ✅ Rejected malformed email with HTTP 400');

    // 2e. Missing consent
    const noConsentRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: Object.assign({}, leadPayload, { consent: false }),
    });
    assert.equal(noConsentRes.status, 400, 'Missing consent must return 400');
    assert.match(String(noConsentRes.data.error), /agree to be contacted/i);
    console.log('   ✅ Rejected missing consent with HTTP 400');

    // 3. Test Honeypot Field (Spam Bot Protection)
    console.log('\n3️⃣ Testing spam honeypot trap...');
    const honeypotRes = await request(`${BACKEND_URL}/api/leads`, {
      method: 'POST',
      body: Object.assign({}, leadPayload, {
        company_website: 'https://spambot-automated-filler.com',
      }),
    });
    assert.equal(honeypotRes.status, 201, 'Honeypot should silently return 201');
    assert.equal(honeypotRes.data.ok, true);
    assert.equal(honeypotRes.data.id, undefined, 'Honeypot request must NOT return an id (silent discard)');
    console.log('   ✅ Spam honeypot silently trapped and discarded without saving');

    // 4. Verify Platform Admin Visibility & Tenant Isolation
    console.log('\n4️⃣ Verifying platform admin visibility & tenant isolation...');
    const loginRes = await request(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      body: {
        email: 'admin@medibot.local',
        password: 'medibot-admin',
      },
    });
    assert.equal(loginRes.status, 200);
    const adminToken = loginRes.data.token;

    const platformLeadsRes = await request(`${BACKEND_URL}/api/platform/leads`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(platformLeadsRes.status, 200);
    assert.ok(Array.isArray(platformLeadsRes.data));

    const foundLead = platformLeadsRes.data.find((l) => l.email === uniqueEmail);
    assert.ok(foundLead, 'Submitted marketing lead must be listed in platform leads');
    assert.equal(foundLead.clinic_name, 'Roy Heart & Dental Care Center');
    assert.equal(foundLead.clinic, null, 'Public lead must have clinic: null (no browser spoofing)');
    assert.equal(foundLead.scope, 'platform', 'Public lead must have scope: platform');
    console.log('   ✅ Verified lead listed in platform leads with scope: platform and clinic: null');

    console.log('\n🎉 ALL LEAD CAPTURE TESTS PASSED SUCCESSFULLY!\n');
  } catch (err) {
    console.error('❌ Lead capture test error:', err);
    process.exitCode = 1;
  } finally {
    console.log('🧹 Cleaning up test backend process...');
    if (backendProcess && backendProcess.pid) {
      try {
        execSync(`taskkill /F /T /PID ${backendProcess.pid}`, { stdio: 'ignore' });
      } catch {}
      console.log('   Backend stopped.');
    }
  }
}

runLeadCaptureTests();
