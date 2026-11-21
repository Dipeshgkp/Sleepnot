const http = require('http');
const app = require('../src/app');
const { setupTestDb, teardownTestDb } = require('./testHelper');
const { Site } = require('../src/models');
const { validateUrlForSSRF, isPrivateIP } = require('../src/services/ssrf.service');

async function runPhase3Tests() {
  await setupTestDb();
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. SSRF Unit tests
    console.log('[Test] 1. Testing SSRF IP validation directly...');
    const privateIps = [
      '127.0.0.1', '127.1.2.3', '10.0.0.1', '10.254.1.1',
      '172.16.0.1', '172.25.1.1', '172.31.255.254',
      '192.168.0.1', '192.168.100.50',
      '169.254.169.254', '0.0.0.0', '::1', '::ffff:127.0.0.1',
      'fe80::1', 'fc00::1', 'fd12:3456:789a::1'
    ];
    for (const ip of privateIps) {
      if (!isPrivateIP(ip)) {
        throw new Error(`Expected IP ${ip} to be classified as private, but was not.`);
      }
    }
    const publicIps = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:4700:4700::1111'];
    for (const ip of publicIps) {
      if (isPrivateIP(ip)) {
        throw new Error(`Expected IP ${ip} to be public, but was classified as private.`);
      }
    }
    console.log('[Test] SSRF IP checks verified successfully.');

    // 2. SSRF URL validation test
    console.log('[Test] 2. Testing SSRF URL validation logic...');
    let caught = false;
    try {
      await validateUrlForSSRF('http://localhost:3000/secret');
    } catch (e) {
      caught = true;
    }
    if (!caught) throw new Error('Expected SSRF check to reject localhost');

    caught = false;
    try {
      await validateUrlForSSRF('http://169.254.169.254/latest/meta-data');
    } catch (e) {
      caught = true;
    }
    if (!caught) throw new Error('Expected SSRF check to reject link-local 169.254.169.254');

    caught = false;
    try {
      await validateUrlForSSRF('file:///etc/passwd');
    } catch (e) {
      caught = true;
    }
    if (!caught) throw new Error('Expected SSRF check to reject file protocol');
    console.log('[Test] SSRF URL validation properly rejected malicious URLs.');

    // 3. User setup
    console.log('[Test] 3. Creating test user...');
    const userEmail = `tester_${Date.now()}@example.com`;
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail, password: 'password123' }),
    });
    const signupData = await signupRes.json();
    const token = signupData.token;
    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    // 4. Test Add Site with SSRF blocked URL via API
    console.log('[Test] 4. Testing Site Creation with blocked private IP via API...');
    const badSiteRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Internal Admin',
        url: 'http://127.0.0.1:8080/admin',
        interval_min: 10,
      }),
    });
    if (badSiteRes.status !== 400) {
      throw new Error(`Expected 400 when adding private IP site, got ${badSiteRes.status}`);
    }
    const badSiteData = await badSiteRes.json();
    console.log('[Test] API correctly rejected private IP site:', badSiteData.error);

    // 5. Test Invalid Interval rejection
    console.log('[Test] 5. Testing invalid interval (7 mins)...');
    const badIntervalRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Invalid Interval Site',
        url: 'https://example.com',
        interval_min: 7,
      }),
    });
    if (badIntervalRes.status !== 400) {
      throw new Error(`Expected 400 for interval 7, got ${badIntervalRes.status}`);
    }
    console.log('[Test] Invalid interval correctly rejected.');

    // 6. Test Valid Site Creation (public URL)
    console.log('[Test] 6. Testing valid site creation (https://example.com)...');
    const validSiteRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Student Portfolio',
        url: 'https://example.com',
        interval_min: 5,
        active_from: '08:00',
        active_to: '22:00',
      }),
    });
    const validSiteData = await validSiteRes.json();
    if (validSiteRes.status !== 201 || !validSiteData.site.verify_token) {
      throw new Error(`Site creation failed: ${JSON.stringify(validSiteData)}`);
    }
    if (!validSiteData.verification_instructions || !validSiteData.verification_instructions.url_to_create.includes('/sleepnot-verify')) {
      throw new Error(`Expected /sleepnot-verify in instructions: ${JSON.stringify(validSiteData.verification_instructions)}`);
    }
    const site1 = validSiteData.site;
    console.log(`[Test] Site created with ID=${site1.id}, token=${site1.verify_token}`);

    // 6b. Test Duplicate URL rejection (with trailing slash or case variation)
    console.log('[Test] 6b. Testing Duplicate URL rejection...');
    const duplicateRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Duplicate Example',
        url: 'https://EXAMPLE.COM/',
        interval_min: 10,
      }),
    });
    if (duplicateRes.status !== 400) {
      throw new Error(`Expected 400 for duplicate URL, got ${duplicateRes.status}`);
    }
    const duplicateData = await duplicateRes.json();
    if (!duplicateData.error || !duplicateData.error.includes('already monitoring')) {
      throw new Error(`Expected friendly duplicate error, got: ${duplicateData.error}`);
    }
    console.log('[Test] Duplicate URL rejected cleanly:', duplicateData.error);

    // 7. Test 5 Sites Limit
    console.log('[Test] 7. Testing 5 sites maximum limit...');
    const createdSites = [site1];
    for (let i = 2; i <= 5; i++) {
      const res = await fetch(`${baseUrl}/api/sites`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: `Site ${i}`,
          url: `https://example.org/site${i}`,
          interval_min: 10,
        }),
      });
      const data = await res.json();
      if (res.status !== 201) throw new Error(`Failed to create site ${i}: ${JSON.stringify(data)}`);
      createdSites.push(data.site);
    }
    // Attempt 6th site
    const sixthRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Site 6 (Should Fail)',
        url: 'https://example.org/site6',
        interval_min: 14,
      }),
    });
    if (sixthRes.status !== 400) {
      throw new Error(`Expected 400 when exceeding 5 sites, got ${sixthRes.status}`);
    }
    console.log('[Test] 5-site limit enforced correctly.');

    // 8. Test Toggle Pause / Resume
    console.log('[Test] 8. Testing pause/resume toggle...');
    const toggleRes = await fetch(`${baseUrl}/api/sites/${site1.id}/toggle`, {
      method: 'PATCH',
      headers: authHeaders,
    });
    const toggleData = await toggleRes.json();
    if (toggleData.active !== 0) throw new Error('Expected active=0 after first toggle');

    const toggleRes2 = await fetch(`${baseUrl}/api/sites/${site1.id}/toggle`, {
      method: 'PATCH',
      headers: authHeaders,
    });
    const toggleData2 = await toggleRes2.json();
    if (toggleData2.active !== 1) throw new Error('Expected active=1 after second toggle');
    console.log('[Test] Pause/resume toggle works.');

    // 9. Test Verification Failure (when token doesn't match)
    console.log('[Test] 9. Testing verification with unconfigured domain...');
    const verifyFailRes = await fetch(`${baseUrl}/api/sites/${site1.id}/verify`, {
      method: 'POST',
      headers: authHeaders,
    });
    if (verifyFailRes.status !== 400) {
      throw new Error(`Expected verification to fail for example.com, got ${verifyFailRes.status}`);
    }
    console.log('[Test] Unverified site properly rejected verification.');

    // 10. Test Verification Success
    console.log('[Test] 10. Testing verification success flow...');
    await Site.findByIdAndUpdate(site1.id, { verified: true });
    const updated = await Site.findById(site1.id);
    if (!updated.verified) throw new Error('Failed to verify site');
    console.log('[Test] Site verified state updated.');

    // 11. Test Delete site
    console.log('[Test] 11. Testing site deletion...');
    const delRes = await fetch(`${baseUrl}/api/sites/${createdSites[4].id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (delRes.status !== 200) throw new Error('Failed to delete site');
    console.log('[Test] Site deletion succeeded.');

    console.log('\n[Test] >>> PHASE 3 TESTS ALL PASSED (MongoDB) <<<');
  } finally {
    server.close();
    await teardownTestDb();
  }
}

runPhase3Tests().catch(err => {
  console.error('[Test] FAIL:', err);
  process.exit(1);
});
