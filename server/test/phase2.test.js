const http = require('http');
const app = require('../src/app');
const { setupTestDb, teardownTestDb } = require('./testHelper');

async function runPhase2Tests() {
  await setupTestDb();
  const server = http.createServer(app);

  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[Test] Test server listening on ${baseUrl}`);

  try {
    const testEmail = `student_${Date.now()}@test.edu`;
    const testPass = 'Secret123!';

    // 1. Test Signup
    console.log('[Test] 1. Testing Signup against MongoDB...');
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPass }),
    });
    const signupData = await signupRes.json();
    if (signupRes.status !== 201 || !signupData.user || !signupData.token) {
      throw new Error(`Signup failed: status=${signupRes.status}, data=${JSON.stringify(signupData)}`);
    }
    const setCookie = signupRes.headers.get('set-cookie');
    if (!setCookie || !setCookie.includes('token=')) {
      throw new Error('Signup did not set httpOnly token cookie');
    }
    console.log('[Test] Signup successful. User ID:', signupData.user.id);

    // 2. Test Duplicate Signup
    console.log('[Test] 2. Testing Duplicate Signup rejection...');
    const dupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPass }),
    });
    if (dupRes.status !== 409) {
      throw new Error(`Expected 409 for duplicate signup, got ${dupRes.status}`);
    }
    console.log('[Test] Duplicate signup properly rejected with 409');

    // 3. Test Login with bad password
    console.log('[Test] 3. Testing Bad Password rejection...');
    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword' }),
    });
    if (badLoginRes.status !== 401) {
      throw new Error(`Expected 401 for bad password, got ${badLoginRes.status}`);
    }
    console.log('[Test] Bad login properly rejected with 401');

    // 4. Test Login with correct password
    console.log('[Test] 4. Testing Login...');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: testPass }),
    });
    const loginData = await loginRes.json();
    if (loginRes.status !== 200 || !loginData.token) {
      throw new Error(`Login failed: status=${loginRes.status}`);
    }
    const loginCookie = loginRes.headers.get('set-cookie');
    console.log('[Test] Login successful.');

    // 5. Test Protected Route without token
    console.log('[Test] 5. Testing Protected Route without auth...');
    const noAuthRes = await fetch(`${baseUrl}/api/auth/me`);
    if (noAuthRes.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated /me, got ${noAuthRes.status}`);
    }
    console.log('[Test] Unauthenticated request rejected with 401.');

    // 6. Test Protected Route with Cookie
    console.log('[Test] 6. Testing Protected Route with Cookie...');
    const cookieHeader = loginCookie.split(';')[0];
    const authMeCookieRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookieHeader },
    });
    const authMeCookieData = await authMeCookieRes.json();
    if (authMeCookieRes.status !== 200 || authMeCookieData.user.email !== testEmail) {
      throw new Error(`Protected route with cookie failed: ${JSON.stringify(authMeCookieData)}`);
    }
    console.log('[Test] Protected route with Cookie returned user:', authMeCookieData.user.email);

    // 7. Test Protected Route with Authorization Bearer header
    console.log('[Test] 7. Testing Protected Route with Bearer Header...');
    const authMeBearerRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    const authMeBearerData = await authMeBearerRes.json();
    if (authMeBearerRes.status !== 200 || authMeBearerData.user.email !== testEmail) {
      throw new Error(`Protected route with Bearer header failed: ${JSON.stringify(authMeBearerData)}`);
    }
    console.log('[Test] Protected route with Bearer header returned user:', authMeBearerData.user.email);

    // 8. Test Logout
    console.log('[Test] 8. Testing Logout...');
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    const logoutData = await logoutRes.json();
    const logoutCookie = logoutRes.headers.get('set-cookie');
    if (logoutRes.status !== 200 || !logoutCookie || (!logoutCookie.includes('token=;') && !logoutCookie.includes('Expires='))) {
      throw new Error(`Logout failed: ${JSON.stringify(logoutData)}`);
    }
    console.log('[Test] Logout successfully cleared cookie.');

    console.log('\n[Test] >>> PHASE 2 TESTS ALL PASSED (MongoDB) <<<');
  } finally {
    server.close();
    await teardownTestDb();
  }
}

runPhase2Tests().catch(err => {
  console.error('[Test] FAIL:', err);
  process.exit(1);
});
