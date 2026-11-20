const http = require('http');
const assert = require('assert');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const app = require('../src/app');
const { User } = require('../src/models');
const config = require('../src/config/env');

let mongoServer;
let server;
let baseUrl;

async function request(path, options = {}) {
  const url = new URL(path, baseUrl);
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const body = options.body ? JSON.stringify(options.body) : undefined;

  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      {
        method: options.method || 'GET',
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(data);
          } catch (e) {
            json = data;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function runTests() {
  console.log('\n======================================================');
  console.log('   TESTING PASSWORD RESET & SESSION INVALIDATION');
  console.log('======================================================');

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[Test] Test server listening on ${baseUrl}`);

  try {
    // 1. Create a test user
    const testEmail = `reset_user_${Date.now()}@test.edu`;
    const signupRes = await request('/api/auth/signup', {
      method: 'POST',
      body: { email: testEmail, password: 'InitialPassword123!' },
    });
    assert.strictEqual(signupRes.status, 201, 'Signup should succeed');
    const oldToken = signupRes.body.token;

    // Verify session works with old token
    const meResBefore = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.strictEqual(meResBefore.status, 200, 'Session should be valid before reset');

    // 2. Test User Enumeration Defense
    console.log('[Test] 1. Testing user enumeration defense on /api/auth/forgot-password...');
    const nonExistentRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'nonexistent-user-123456@nowhere.com' },
    });
    assert.strictEqual(nonExistentRes.status, 200);
    assert.strictEqual(
      nonExistentRes.body.message,
      'If an account with that email exists, a password reset link has been sent.'
    );

    const existingRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: testEmail },
    });
    assert.strictEqual(existingRes.status, 200);
    assert.strictEqual(existingRes.body.message, nonExistentRes.body.message);
    console.log('[PASS] Enumeration protection verified: identical response returned for existing and non-existing email.');

    // 3. Test token generation & storage in DB
    console.log('[Test] 2. Inspecting single-use token in database...');
    const userInDb = await User.findOne({ email: testEmail }).select('+passwordResetToken +passwordResetExpires');
    assert.ok(userInDb.passwordResetToken, 'Reset token should be stored in DB');
    assert.ok(userInDb.passwordResetExpires > new Date(), 'Reset token should expire in future');

    // 4. Test rate limiting: max 5 requests per hour per IP & per email
    console.log('[Test] 3. Testing rate limit (5 requests per hour)...');
    // We already made 2 IP requests above (nonExistentRes and existingRes)
    // Next 3 requests should succeed (total 5 for this IP)
    for (let i = 3; i <= 5; i++) {
      const r = await request('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: `ratelimit_${i}_${Date.now()}@test.com` },
      });
      assert.strictEqual(r.status, 200, `Attempt ${i} should succeed within 5/hour quota`);
    }
    // 6th attempt from this IP should be blocked with 429
    const blockedIpRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: `ratelimit_blocked_${Date.now()}@test.com` },
    });
    assert.strictEqual(blockedIpRes.status, 429, '6th request from IP should be rate limited with 429');
    console.log('[PASS] Rate limiter strictly enforced 5 requests/hour limit.');

    // 5. Test Invalid and Expired Reset Tokens
    console.log('[Test] 4. Testing invalid and expired tokens on /api/auth/reset-password...');
    const badTokenRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token: 'completely-invalid-token-hex', password: 'NewSecurePassword123!' },
    });
    assert.strictEqual(badTokenRes.status, 400);
    assert.strictEqual(badTokenRes.body.error, 'Invalid or expired password reset link');

    // Simulate expired token
    const rawExpiredToken = 'expired_token_test_12345';
    const hashedExpired = crypto.createHash('sha256').update(rawExpiredToken).digest('hex');
    userInDb.passwordResetToken = hashedExpired;
    userInDb.passwordResetExpires = new Date(Date.now() - 1000); // 1 second ago
    await userInDb.save();

    const expiredRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token: rawExpiredToken, password: 'NewSecurePassword123!' },
    });
    assert.strictEqual(expiredRes.status, 400);
    assert.strictEqual(expiredRes.body.error, 'Invalid or expired password reset link');
    console.log('[PASS] Invalid and expired tokens properly rejected.');

    // 6. Test Successful Password Reset
    console.log('[Test] 5. Testing successful password reset with valid token...');
    const validRawToken = crypto.randomBytes(32).toString('hex');
    const validHashed = crypto.createHash('sha256').update(validRawToken).digest('hex');
    userInDb.passwordResetToken = validHashed;
    userInDb.passwordResetExpires = new Date(Date.now() + 3600000);
    await userInDb.save();

    const resetSuccessRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token: validRawToken, password: 'BrandNewPassword123!' },
    });
    assert.strictEqual(resetSuccessRes.status, 200);
    assert.strictEqual(resetSuccessRes.body.ok, true);
    console.log('[PASS] Password reset succeeded.');

    // 7. Verify Token is Single-Use
    console.log('[Test] 6. Verifying token cannot be reused (single-use constraint)...');
    const reuseRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token: validRawToken, password: 'AnotherPassword123!' },
    });
    assert.strictEqual(reuseRes.status, 400, 'Reused token must be rejected');
    console.log('[PASS] Single-use constraint enforced.');

    // 8. Verify Old Sessions are Invalidated
    console.log('[Test] 7. Verifying all existing sessions are invalidated after password reset...');
    const meResAfter = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.strictEqual(meResAfter.status, 401, 'Old JWT session must be rejected with 401');
    assert.ok(
      meResAfter.body.error.includes('Session invalidated'),
      `Expected session invalidated error, got: ${meResAfter.body.error}`
    );
    console.log('[PASS] Session invalidation verified: old JWT immediately rejected.');

    // 9. Verify New Password Works for Login
    console.log('[Test] 8. Verifying login with new password...');
    const oldLoginFail = await request('/api/auth/login', {
      method: 'POST',
      body: { email: testEmail, password: 'InitialPassword123!' },
    });
    assert.strictEqual(oldLoginFail.status, 401, 'Login with old password should fail');

    const newLoginSuccess = await request('/api/auth/login', {
      method: 'POST',
      body: { email: testEmail, password: 'BrandNewPassword123!' },
    });
    assert.strictEqual(newLoginSuccess.status, 200, 'Login with new password should succeed');
    console.log('[PASS] Login with new password succeeded.');

    console.log('\n✅ ALL PASSWORD RESET & SESSION INVALIDATION TESTS PASSED 100%!\n');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
  }
}

runTests().catch((err) => {
  console.error('[FAIL] Password reset test error:', err);
  process.exit(1);
});
