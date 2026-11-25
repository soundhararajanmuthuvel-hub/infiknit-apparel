const http = require('http');

async function runSecurityTests() {
  console.log('==================================================');
  console.log('  SECURITY TEST SUITE: COOKIES, CORS, RATE-LIMIT  ');
  console.log('==================================================\n');

  // 1. Raw Set-Cookie test
  console.log('[1/4] RAW SET-COOKIE TEST (POST /api/v1/auth/login)');
  const loginRes = await fetch('http://localhost:3001/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@infiknitapparel.in', password: 'ChangeThisSecurePassword2026!' })
  });
  console.log('Status:', loginRes.status, loginRes.statusText);
  console.log('Raw Set-Cookie Header:');
  const setCookies = loginRes.headers.get('set-cookie');
  console.log(setCookies ? setCookies.split(', ').join('\n') : 'NONE');
  console.log('--------------------------------------------------\n');

  // 2. CORS Test with external malicious origin
  console.log('[2/4] CORS TEST WITH EXTERNAL ORIGIN (Origin: https://malicious-attacker.com)');
  const corsRes = await fetch('http://localhost:3001/api/v1/admin/overview', {
    method: 'GET',
    headers: {
      'Origin': 'https://malicious-attacker.com',
      'Cookie': setCookies || ''
    }
  });
  console.log('Status:', corsRes.status);
  console.log('Access-Control-Allow-Origin:', corsRes.headers.get('access-control-allow-origin') || 'NOT_PRESENT (BLOCKED / PROTECTED)');
  console.log('Access-Control-Allow-Credentials:', corsRes.headers.get('access-control-allow-credentials') || 'NOT_PRESENT');
  console.log('--------------------------------------------------\n');

  // 3. Brute Force & Rate Limit Test (Trigger lockout after failed attempts)
  console.log('[3/4] RATE-LIMIT / BRUTE-FORCE LOCKOUT TEST');
  console.log('Sending 6 rapid consecutive bad credential attempts to /api/v1/auth/login...');
  for (let i = 1; i <= 6; i++) {
    const res = await fetch('http://localhost:3001/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test-rate-limit@infiknitapparel.in', password: 'WrongPassword' + i })
    });
    const data = await res.json();
    console.log(`Attempt ${i} -> Status ${res.status}: ${data.error}`);
  }
  console.log('--------------------------------------------------\n');

  // 4. CSRF / Method Enforcement
  console.log('[4/4] CSRF / METHOD & CONTENT-TYPE ENFORCEMENT');
  const csrfRes = await fetch('http://localhost:3001/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'email=admin@infiknitapparel.in&password=ChangeThisSecurePassword2026!'
  });
  console.log('Form-urlencoded submission (CSRF attack vector) -> Status:', csrfRes.status);
  const csrfData = await csrfRes.json().catch(() => ({}));
  console.log('Response:', csrfData);
  console.log('==================================================');
}

runSecurityTests().catch(console.error);
