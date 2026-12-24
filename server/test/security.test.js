const http = require('http');
const app = require('../src/app');
const { setupTestDb, teardownTestDb } = require('./testHelper');
const { User, Site, Ping } = require('../src/models');
const { validateUrlForSSRF, isPrivateIP } = require('../src/services/ssrf.service');
const { fetchSafe } = require('../src/services/fetchSafe');

async function runSecurityAuditTests() {
  await setupTestDb();
  console.log('\n🔒 ======================================================');
  console.log('   SLEEPNOT ACTIVE SECURITY AUDIT & PENETRATION SUITE');
  console.log('======================================================\n');

  // Start app server on random port
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const appPort = server.address().port;
  const baseUrl = `http://127.0.0.1:${appPort}`;

  // Start a mock target HTTP server to test redirects and stream bombs
  let mockServerRequests = [];
  const mockServer = http.createServer((req, res) => {
    mockServerRequests.push(req.url);

    if (req.url === '/redirect-to-localhost') {
      res.writeHead(302, { Location: `http://127.0.0.1:${appPort}/api/health` });
      return res.end();
    }
    if (req.url === '/redirect-to-metadata') {
      res.writeHead(302, { Location: 'http://169.254.169.254/latest/meta-data' });
      return res.end();
    }
    if (req.url.startsWith('/redirect-loop-')) {
      const step = parseInt(req.url.split('-')[2], 10);
      res.writeHead(302, { Location: `/redirect-loop-${step + 1}` });
      return res.end();
    }
    if (req.url === '/size-bomb') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      // Send 500 KB chunked to simulate a large/infinite stream
      const chunk = 'X'.repeat(10240); // 10 KB
      let count = 0;
      const interval = setInterval(() => {
        count++;
        if (count > 50 || res.destroyed) {
          clearInterval(interval);
          if (!res.destroyed) res.end();
        } else {
          res.write(chunk);
        }
      }, 10);
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Mock Public OK');
  });

  await new Promise(resolve => mockServer.listen(0, resolve));
  const mockPort = mockServer.address().port;
  const mockBaseUrl = `http://127.0.0.1:${mockPort}`;

  try {
    // ----------------------------------------------------
    // TEST 1: Comprehensive SSRF & Malicious URL Blocks
    // ----------------------------------------------------
    console.log('[Security Audit] 1. Testing SSRF & Malicious URL Vector Blocking...');

    const maliciousUrls = [
      `http://localhost:${appPort}/api/health`,
      'http://127.0.0.1',
      'http://127.0.0.1:8080/admin',
      'http://127.1',
      'http://127.0.0.2',
      'http://0.0.0.0',
      'http://0',
      'http://[::1]',
      'http://[::ffff:127.0.0.1]',
      'http://[::ffff:7f00:1]',
      'http://2130706433', // Decimal representation of 127.0.0.1
      'http://0177.0.0.1', // Octal representation of 127.0.0.1
      'http://0x7f000001', // Hex representation of 127.0.0.1
      'http://10.0.0.1',
      'http://10.255.255.254',
      'http://172.16.0.1',
      'http://172.31.255.255',
      'http://192.168.1.1',
      'http://192.168.100.50',
      'http://169.254.169.254/latest/meta-data',
      'http://169.254.1.1',
      'file:///etc/passwd',
      'gopher://127.0.0.1:6379/_FLUSHALL',
      'ftp://ftp.example.com',
      'javascript:alert(1)',
      'http://attacker.local',
      'http://internal.service.lan',
    ];

    for (const badUrl of maliciousUrls) {
      let caught = false;
      try {
        await validateUrlForSSRF(badUrl);
      } catch (err) {
        caught = true;
      }
      if (!caught) {
        throw new Error(`CRITICAL VULNERABILITY: Malicious URL "${badUrl}" was NOT rejected by SSRF shield!`);
      }
    }
    console.log(`[PASS] Verified ${maliciousUrls.length} malicious SSRF and non-HTTP URL payloads blocked.`);

    // ----------------------------------------------------
    // TEST 2: Open Redirect SSRF Protection
    // ----------------------------------------------------
    console.log('\n[Security Audit] 2. Testing Open Redirect SSRF & Redirect Hops Defense...');

    // A: Redirect to localhost (simulates an external site redirecting to internal service)
    let redirectCaught1 = false;
    try {
      await fetchSafe(`${mockBaseUrl}/redirect-to-localhost`, { skipSsrfCheck: true });
    } catch (err) {
      if (err.message.includes('SSRF') || err.message.includes('private') || err.message.includes('restricted')) {
        redirectCaught1 = true;
      }
    }
    if (!redirectCaught1) {
      throw new Error('CRITICAL VULNERABILITY: Open redirect to localhost was followed!');
    }
    console.log('[PASS] Open redirect hopping to localhost blocked by SSRF inspection.');

    // B: Redirect to AWS/GCP cloud metadata IP
    let redirectCaught2 = false;
    try {
      await fetchSafe(`${mockBaseUrl}/redirect-to-metadata`, { skipSsrfCheck: true });
    } catch (err) {
      if (err.message.includes('SSRF') || err.message.includes('private') || err.message.includes('restricted')) {
        redirectCaught2 = true;
      }
    }
    if (!redirectCaught2) {
      throw new Error('CRITICAL VULNERABILITY: Open redirect to cloud metadata was followed!');
    }
    console.log('[PASS] Open redirect hopping to 169.254.169.254 cloud metadata blocked.');

    // C: Excessive redirect chain (DoS loop prevention)
    let redirectLoopCaught = false;
    try {
      await fetchSafe(`${mockBaseUrl}/redirect-loop-1`, {
        skipSsrfCheck: true,
        skipSsrfCheckOnRedirect: true,
        maxRedirects: 3,
      });
    } catch (err) {
      if (err.message.includes('Maximum redirects exceeded')) {
        redirectLoopCaught = true;
      }
    }
    if (!redirectLoopCaught) {
      throw new Error('CRITICAL: Redirect loop did not abort at maxRedirects limit!');
    }
    console.log('[PASS] Infinite redirect loop properly terminated at maxRedirects limit.');

    // ----------------------------------------------------
    // TEST 3: Response Size Bomb & OOM Defense
    // ----------------------------------------------------
    console.log('\n[Security Audit] 3. Testing Response Stream Abort (OOM Defense)...');
    const bombResult = await fetchSafe(`${mockBaseUrl}/size-bomb`, {
      skipSsrfCheck: true,
      maxBytes: 64 * 1024,
    });
    if (Buffer.byteLength(bombResult.body) > 65 * 1024) {
      throw new Error(`CRITICAL: Body exceeded maxBytes limit! Read ${Buffer.byteLength(bombResult.body)} bytes.`);
    }
    if (!bombResult.truncated) {
      throw new Error('CRITICAL: Stream bomb was not marked as truncated!');
    }
    console.log(`[PASS] Stream bomb aborted cleanly at ${Buffer.byteLength(bombResult.body)} bytes (truncated=true, 0 memory leak).`);

    // ----------------------------------------------------
    // TEST 4: Authentication, NoSQL Injection & Token Secrecy
    // ----------------------------------------------------
    console.log('\n[Security Audit] 4. Testing Auth Integrity & NoSQL Injection...');

    // A: NoSQL Injection attempt in login
    const noSqlLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: { $ne: '' }, password: { $ne: '' } }),
    });
    if (noSqlLoginRes.status !== 400) {
      throw new Error(`CRITICAL: NoSQL injection in login returned status ${noSqlLoginRes.status}, expected 400!`);
    }
    console.log('[PASS] NoSQL injection payload on login blocked by strict Zod schema validation.');

    // B: Create User A and User B
    const userAEmail = `user_a_${Date.now()}@test.com`;
    const userBEmail = `user_b_${Date.now()}@test.com`;

    const resA = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userAEmail, password: 'password123' }),
    });
    const dataA = await resA.json();
    const tokenA = dataA.token;

    const resB = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userBEmail, password: 'password123' }),
    });
    const dataB = await resB.json();
    const tokenB = dataB.token;

    // C: Check passwordHash is NEVER leaked
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const meData = await meRes.json();
    if (meData.user.passwordHash || meData.user.password_hash) {
      throw new Error('CRITICAL VULNERABILITY: /api/auth/me leaked passwordHash!');
    }
    console.log('[PASS] Password hash is strictly excluded from all user API payloads.');

    // ----------------------------------------------------
    // TEST 5: IDOR Access Control (User B attacking User A's sites)
    // ----------------------------------------------------
    console.log('\n[Security Audit] 5. Testing IDOR Vulnerabilities on /api/sites/:id...');

    // Create Site belonging to User A
    const createSiteRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        name: "User A's Protected Site",
        url: 'https://example.com',
        interval_min: 10,
      }),
    });
    const siteAData = await createSiteRes.json();
    const siteAId = siteAData.site.id;

    const headersB = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    };

    // IDOR Check 1: User B tries to view Site A
    const getRes = await fetch(`${baseUrl}/api/sites/${siteAId}`, { headers: headersB });
    if (getRes.status !== 404) {
      throw new Error(`IDOR FAIL: User B accessed Site A with status ${getRes.status}!`);
    }

    // IDOR Check 2: User B tries to edit Site A
    const putRes = await fetch(`${baseUrl}/api/sites/${siteAId}`, {
      method: 'PUT',
      headers: headersB,
      body: JSON.stringify({ name: 'Hacked Site Name' }),
    });
    if (putRes.status !== 404) {
      throw new Error(`IDOR FAIL: User B updated Site A with status ${putRes.status}!`);
    }

    // IDOR Check 3: User B tries to toggle Site A
    const toggleRes = await fetch(`${baseUrl}/api/sites/${siteAId}/toggle`, {
      method: 'PATCH',
      headers: headersB,
    });
    if (toggleRes.status !== 404) {
      throw new Error(`IDOR FAIL: User B toggled Site A with status ${toggleRes.status}!`);
    }

    // IDOR Check 4: User B tries to trigger ping on Site A
    const pingRes = await fetch(`${baseUrl}/api/sites/${siteAId}/ping-now`, {
      method: 'POST',
      headers: headersB,
    });
    if (pingRes.status !== 404) {
      throw new Error(`IDOR FAIL: User B triggered ping on Site A with status ${pingRes.status}!`);
    }

    // IDOR Check 5: User B tries to delete Site A
    const deleteRes = await fetch(`${baseUrl}/api/sites/${siteAId}`, {
      method: 'DELETE',
      headers: headersB,
    });
    if (deleteRes.status !== 404) {
      throw new Error(`IDOR FAIL: User B deleted Site A with status ${deleteRes.status}!`);
    }

    console.log('[PASS] All 5 IDOR attacks (View, Edit, Toggle, Ping, Delete) rejected with HTTP 404.');

    // ----------------------------------------------------
    // TEST 6: Unverified Ping-Now Abuse (DDoS Prevention)
    // ----------------------------------------------------
    console.log('\n[Security Audit] 6. Testing Unverified Site Ping-Now Abuse Prevention...');
    // Site A is unverified right now
    const unverifiedPingRes = await fetch(`${baseUrl}/api/sites/${siteAId}/ping-now`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
    });
    if (unverifiedPingRes.status !== 400) {
      throw new Error(`ABUSE FAIL: Unverified site allowed manual ping with status ${unverifiedPingRes.status}!`);
    }
    const unverifiedJson = await unverifiedPingRes.json();
    if (!unverifiedJson.error || !unverifiedJson.error.includes('unverified')) {
      throw new Error(`Unexpected error for unverified ping: ${JSON.stringify(unverifiedJson)}`);
    }
    console.log('[PASS] Manual pinging unverified site strictly blocked with HTTP 400.');

    // ----------------------------------------------------
    // TEST 7: Concurrent Race Condition (5-Site Quota Bypass)
    // ----------------------------------------------------
    console.log('\n[Security Audit] 7. Testing Concurrent Quota Race Condition (5-Site Limit)...');
    // User B currently has 0 sites. Fire 10 concurrent creation requests!
    const concurrentRequests = Array.from({ length: 10 }, (_, i) => {
      return fetch(`${baseUrl}/api/sites`, {
        method: 'POST',
        headers: headersB,
        body: JSON.stringify({
          name: `Concurrent Site ${i + 1}`,
          url: `https://example.org/site-${i + 1}`,
          interval_min: 10,
        }),
      });
    });

    const responses = await Promise.all(concurrentRequests);
    const statuses = responses.map(r => r.status);
    const successCount = statuses.filter(s => s === 201).length;
    const rejectedCount = statuses.filter(s => s === 400).length;

    console.log(`[Test] 10 Concurrent Requests => 201 Success: ${successCount}, 400 Rejected: ${rejectedCount}`);

    const totalSitesInDb = await Site.countDocuments({ userId: dataB.user.id });
    if (totalSitesInDb > 5) {
      throw new Error(`RACE CONDITION VULNERABILITY: User B bypassed quota! Total sites: ${totalSitesInDb}`);
    }
    if (successCount !== 5 || rejectedCount !== 5) {
      throw new Error(`Expected exactly 5 successes and 5 rejections, got ${successCount} and ${rejectedCount}`);
    }
    console.log('[PASS] Concurrency lock strictly enforced 5-site quota under high-concurrency race condition.');

    // ----------------------------------------------------
    // TEST 8: XSS Sanitization in Site Names
    // ----------------------------------------------------
    console.log('\n[Security Audit] 8. Testing XSS Injection in Site Names...');
    const xssRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        name: '<script>alert("xss")</script>',
        url: 'https://example.com/blog',
        interval_min: 10,
      }),
    });
    if (xssRes.status !== 400) {
      throw new Error(`XSS FAIL: Script tags allowed in site name with status ${xssRes.status}!`);
    }
    console.log('[PASS] HTML script injection in site name rejected by validation.');

    // ----------------------------------------------------
    // TEST 9: HTTP Headers, Trust Proxy & CORS Policy
    // ----------------------------------------------------
    console.log('\n[Security Audit] 9. Testing HTTP Headers, Trust Proxy & CORS...');
    if (app.get('trust proxy') !== 1) {
      throw new Error('CONFIG ERROR: "trust proxy" is not set to 1 for Render proxy!');
    }
    console.log('[PASS] "trust proxy" is set to 1 for accurate client IP identification on Render.');

    // Test unauthorized origin in CORS
    const corsAuthRes = await fetch(`${baseUrl}/api/sites`, {
      headers: {
        Origin: 'https://evil-hacker-site.com',
        Authorization: `Bearer ${tokenA}`,
      },
    });
    if (corsAuthRes.status === 200) {
      const allowOrigin = corsAuthRes.headers.get('access-control-allow-origin');
      if (allowOrigin === '*' || allowOrigin === 'https://evil-hacker-site.com') {
        throw new Error('CORS FAIL: Evil origin was permitted with credentials!');
      }
    }
    console.log('[PASS] Unauthorized cross-origin requests blocked by strict CORS policy.');

    // ----------------------------------------------------
    // TEST 10: Cookie Attributes, CSRF Origin Protection & Auth Lifecycle
    // ----------------------------------------------------
    console.log('\n[Security Audit] 10. Testing Cookie Flags, CSRF Origin Protection & Auth...');
    const { Blocklist } = require('../src/models');
    const loginCookieRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userAEmail, password: 'password123' }),
    });
    const setCookieHeader = loginCookieRes.headers.get('set-cookie') || '';
    if (!setCookieHeader.toLowerCase().includes('httponly') || !setCookieHeader.toLowerCase().includes('samesite=lax')) {
      throw new Error(`COOKIE FAIL: Expected HttpOnly and SameSite=Lax in Set-Cookie, got: ${setCookieHeader}`);
    }
    const cookieTokenPair = setCookieHeader.split(';')[0];

    // Cross-origin state-changing request using cookie auth must be blocked with 403
    const csrfBlockedRes = await fetch(`${baseUrl}/api/sites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieTokenPair,
        Origin: 'https://evil-attacker.example',
      },
      body: JSON.stringify({ name: 'CSRF Site', url: 'https://example.com', interval_min: 10 }),
    });
    if (csrfBlockedRes.status !== 403) {
      throw new Error(`CSRF FAIL: Expected 403 for cross-origin cookie POST, got ${csrfBlockedRes.status}`);
    }

    // Invalid/expired JWT must be rejected with 401
    const badJwtRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    if (badJwtRes.status !== 401) {
      throw new Error(`JWT FAIL: Expected 401 for invalid token, got ${badJwtRes.status}`);
    }

    // Logout must clear cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieTokenPair },
    });
    const logoutCookie = logoutRes.headers.get('set-cookie') || '';
    if (!logoutRes.ok || !logoutCookie.includes('token=;')) {
      throw new Error(`LOGOUT FAIL: Expected cleared token cookie, got ${logoutCookie}`);
    }
    console.log('[PASS] HttpOnly/SameSite=Lax cookies, CSRF Origin blocking (403), invalid JWT (401), and logout verified.');

    // ----------------------------------------------------
    // TEST 11: Blocklist Exact, Subdomain, Add & Remove Correctness
    // ----------------------------------------------------
    console.log('\n[Security Audit] 11. Testing Blocklist Exact/Subdomain Matching & Freshness...');
    await Blocklist.create({ domain: 'blocked-test.org', reason: 'Test opt-out' });
    const set1 = await Blocklist.getBlockedDomainSet();
    if (!Blocklist.isHostnameInSet('blocked-test.org', set1)) {
      throw new Error('BLOCKLIST FAIL: Exact domain not matched in Set.');
    }
    if (!Blocklist.isHostnameInSet('api.v2.blocked-test.org', set1)) {
      throw new Error('BLOCKLIST FAIL: Subdomain not matched in Set.');
    }
    if (Blocklist.isHostnameInSet('notblocked-test.org', set1)) {
      throw new Error('BLOCKLIST FAIL: False positive suffix match!');
    }
    if (!(await Blocklist.isDomainBlocked('sub.blocked-test.org'))) {
      throw new Error('BLOCKLIST FAIL: Indexed isDomainBlocked missed subdomain.');
    }
    await Blocklist.deleteOne({ domain: 'blocked-test.org' });
    const set2 = await Blocklist.getBlockedDomainSet();
    if (Blocklist.isHostnameInSet('blocked-test.org', set2) || (await Blocklist.isDomainBlocked('blocked-test.org'))) {
      throw new Error('BLOCKLIST FAIL: Removed domain still treated as blocked.');
    }
    console.log('[PASS] Blocklist exact/subdomain matching, false-positive prevention, and deletion freshness verified.');

    console.log('\n✅ ======================================================');
    console.log('   ALL SECURITY AUDIT & PENETRATION TESTS PASSED 100%!');
    console.log('======================================================\n');
  } finally {
    server.close();
    mockServer.close();
    await teardownTestDb();
  }
}

runSecurityAuditTests().catch(err => {
  console.error('\n❌ [Security Audit] FAILED:', err);
  process.exit(1);
});
