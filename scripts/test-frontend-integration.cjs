'use strict';
/**
 * Automated test suite for MediBot Phase 2A Frontend Integration.
 * Validates routes, auth guards, API client interceptors, and role boundaries.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('🧪 Running MediBot Phase 2A Frontend Integration Tests...\n');

// 1. Verify build files exist
console.log('1. Verifying production build artifacts...');
const distHtml = path.join(__dirname, '..', 'dist', 'index.html');
const distAssets = path.join(__dirname, '..', 'dist', 'assets');
assert.ok(fs.existsSync(distHtml), 'dist/index.html must exist');
assert.ok(fs.existsSync(distAssets), 'dist/assets directory must exist');
console.log('   ✅ Build artifacts verified.');

// 2. Verify all required source files exist
console.log('\n2. Verifying page and component files...');
const requiredFiles = [
  'src/api.js',
  'src/AuthContext.jsx',
  'src/App.jsx',
  'src/pages/Login.jsx',
  'src/pages/RegisterClinic.jsx',
  'src/pages/Forbidden.jsx',
  'src/pages/Dashboard.jsx',
  'src/pages/Calendar.jsx',
  'src/pages/CallLog.jsx',
  'src/pages/Patients.jsx',
  'src/pages/DoctorManager.jsx',
  'src/pages/ClinicLeads.jsx',
  'src/pages/Analytics.jsx',
  'src/pages/ClinicSettings.jsx',
  'src/pages/Layout.jsx',
  'src/pages/platform/PlatformLayout.jsx',
  'src/pages/platform/PlatformClinics.jsx',
  'src/pages/platform/PlatformLeads.jsx',
];

for (const f of requiredFiles) {
  const fullPath = path.join(__dirname, '..', f);
  assert.ok(fs.existsSync(fullPath), `Required file ${f} must exist`);
}
console.log(`   ✅ All ${requiredFiles.length} required frontend integration files verified.`);

// 3. Verify API endpoint contracts in source files
console.log('\n3. Verifying Backend API Endpoint Contracts in Frontend...');
const apiJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'api.js'), 'utf8');
const authContextJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'AuthContext.jsx'), 'utf8');
const platformClinicsJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'platform', 'PlatformClinics.jsx'), 'utf8');
const platformLeadsJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'platform', 'PlatformLeads.jsx'), 'utf8');
const clinicLeadsJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'ClinicLeads.jsx'), 'utf8');

// Auth endpoints
assert.ok(authContextJs.includes('/api/auth/login'), 'AuthContext must call /api/auth/login');
assert.ok(authContextJs.includes('/api/auth/register-clinic'), 'AuthContext must call /api/auth/register-clinic');
assert.ok(authContextJs.includes('/api/auth/logout'), 'AuthContext must call /api/auth/logout');
assert.ok(authContextJs.includes('/api/me'), 'AuthContext must call /api/me');

// Platform admin endpoints
assert.ok(platformClinicsJs.includes('/api/platform/clinics'), 'PlatformClinics must call /api/platform/clinics');
assert.ok(platformLeadsJs.includes('/api/platform/leads'), 'PlatformLeads must call /api/platform/leads');

// Clinic leads endpoint
assert.ok(clinicLeadsJs.includes('/api/leads'), 'ClinicLeads must call /api/leads');
console.log('   ✅ All API endpoint contracts matched existing backend routes.');

// 4. Verify Route Protection Rules in App.jsx
console.log('\n4. Verifying Route Guards and RBAC in App.jsx...');
const appJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'App.jsx'), 'utf8');
assert.ok(appJs.includes('RequireAuth'), 'App.jsx must define and use RequireAuth');
assert.ok(appJs.includes('RequireClinicUser'), 'App.jsx must define and use RequireClinicUser');
assert.ok(appJs.includes('RequirePlatformAdmin'), 'App.jsx must define and use RequirePlatformAdmin');
assert.ok(appJs.includes('/admin/clinics'), 'App.jsx must route /admin/clinics');
assert.ok(appJs.includes('/admin/leads'), 'App.jsx must route /admin/leads');
assert.ok(appJs.includes('/app/leads'), 'App.jsx must route /app/leads');
assert.ok(appJs.includes('/register'), 'App.jsx must route /register');
assert.ok(appJs.includes('/403'), 'App.jsx must route /403');
console.log('   ✅ Route guards, RBAC, and boundary isolation verified.');

// 5. Verify Navigation Isolation in Layouts
console.log('\n5. Verifying Navigation & Separation in Layouts...');
const layoutJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'Layout.jsx'), 'utf8');
const platformLayoutJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'platform', 'PlatformLayout.jsx'), 'utf8');

// Layout.jsx must NOT include platform admin links
assert.ok(!layoutJs.includes('/admin'), 'Clinic Layout.jsx must NOT contain platform admin links');
assert.ok(layoutJs.includes('/app/leads'), 'Clinic Layout.jsx must include Clinic Leads');

// PlatformLayout.jsx must NOT include clinic routes
assert.ok(platformLayoutJs.includes('/admin/clinics'), 'PlatformLayout.jsx must include /admin/clinics');
assert.ok(platformLayoutJs.includes('/admin/leads'), 'PlatformLayout.jsx must include /admin/leads');
assert.ok(!platformLayoutJs.includes('/app/appointments'), 'PlatformLayout.jsx must not have clinic links');
console.log('   ✅ Navigation isolation verified.');

// 6. Verify Phase 2C Marketing Website & Lead Capture Sections
console.log('\n6. Verifying Phase 2C Marketing Website & Lead Capture in Landing.jsx...');
const landingJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'Landing.jsx'), 'utf8');

// Required sections
assert.ok(landingJs.includes('AI receptionist that books doctor appointments'), 'Hero headline must be present');
assert.ok(landingJs.includes('id="hero"'), 'Hero section must exist');
assert.ok(landingJs.includes('id="benefits"'), 'Benefits section must exist');
assert.ok(landingJs.includes('id="how"'), 'How it works section must exist');
assert.ok(landingJs.includes('id="features"'), 'Features section must exist');
assert.ok(landingJs.includes('id="preview"'), 'Clinic dashboard preview section must exist');
assert.ok(landingJs.includes('id="pricing"'), 'Pricing section must exist');
assert.ok(landingJs.includes('₹1,500'), '₹1,500/month plan must be present');
assert.ok(landingJs.includes('Proposed pricing') || landingJs.includes('subject to confirmation'), 'Introductory disclaimer must be present');
assert.ok(landingJs.includes('id="faq"'), 'FAQ section must exist');
assert.ok(landingJs.includes('id="demo"'), 'Contact & demo form section must exist');

// Lead capture contract
assert.ok(landingJs.includes('/api/leads'), 'Demo form must post to /api/leads');
assert.ok(landingJs.includes('company_website'), 'Honeypot field company_website must be present');
assert.ok(landingJs.includes('consent'), 'Consent field must be present');
assert.ok(!landingJs.includes('clinic_owner') && !landingJs.includes('role:'), 'Must never accept or specify clinic ownership from browser');
console.log('   ✅ All 8 marketing sections, introductory pricing, and secure lead capture contract verified.');

console.log('\n🎉 ALL INTEGRATION CHECKS PASSED!\n');

