const assert = require('assert');

async function run() {
  console.log('=== API SECURITY HARDENING VERIFICATION ===\n');

  // 1. Content-Type rejection test (reject form-urlencoded on JSON API without 500)
  console.log('[1/5] Testing Content-Type enforcement (non-JSON POST)...');
  const resContentType = await fetch('http://localhost:3001/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'email=test%40example.com&password=123'
  });
  const jsonContentType = await resContentType.json();
  console.log(`Status: ${resContentType.status}`, jsonContentType);
  assert.strictEqual(resContentType.status, 415, 'Expected 415 Unsupported Media Type');
  assert.strictEqual(jsonContentType.success, false);
  console.log('✓ Successfully blocked non-JSON Content-Type with HTTP 415 (no 500 error).\n');

  // 2. Malformed JSON body (avoid 500 syntax error)
  console.log('[2/5] Testing Malformed JSON payload...');
  const resMalformedJson = await fetch('http://localhost:3001/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email": "admin@infiknitapparel.in", "password": ' // broken JSON
  });
  const jsonMalformed = await resMalformedJson.json();
  console.log(`Status: ${resMalformedJson.status}`, jsonMalformed);
  assert.strictEqual(resMalformedJson.status, 400, 'Expected 400 Bad Request');
  assert.strictEqual(jsonMalformed.error, 'Malformed JSON payload.');
  console.log('✓ Successfully handled malformed JSON with HTTP 400 (no 500 error).\n');

  // 3. CSRF Origin Verification
  console.log('[3/5] Testing CSRF Cross-Origin POST rejection...');
  const resCsrf = await fetch('http://localhost:3001/api/v1/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://evil-phishing-attacker.com'
    },
    body: JSON.stringify({ name: 'Attacker', email: 'attacker@evil.com', message: 'Hello' })
  });
  const jsonCsrf = await resCsrf.json();
  console.log(`Status: ${resCsrf.status}`, jsonCsrf);
  assert.strictEqual(resCsrf.status, 403, 'Expected 403 Forbidden for disallowed Origin');
  assert(jsonCsrf.error.includes('CSRF validation failed'));
  console.log('✓ Successfully rejected cross-origin POST with HTTP 403.\n');

  // 4. Brute-force Lockout verification (5 attempts lock account, 6th & 7th return lockout)
  console.log('[4/5] Testing Brute-Force Lockout (Attempts 1 through 7)...');
  const targetEmail = 'lockout-test@infiknitapparel.in';

  // Seed user for lockout test
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  const bcrypt = require('bcrypt');
  await prisma.user.upsert({
    where: { email: targetEmail },
    update: { failedLoginAttempts: 0, lockoutUntil: null },
    create: {
      email: targetEmail,
      fullName: 'Lockout Test User',
      phone: '+919999988888',
      passwordHash: await bcrypt.hash('CorrectPassword123!', 10),
      isActive: true,
      isEmailVerified: true
    }
  });

  for (let attempt = 1; attempt <= 7; attempt++) {
    const res = await fetch('http://localhost:3001/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail, password: 'WrongPassword999!' })
    });
    const data = await res.json();
    console.log(`Attempt ${attempt} -> Status ${res.status}:`, data.error);
    if (attempt <= 4) {
      assert.strictEqual(res.status, 401);
      assert(data.error.includes(`Attempt ${attempt} of 5`));
    } else if (attempt === 5) {
      assert([423, 429].includes(res.status), 'Expected 423 or 429 on lockout attempt 5');
      assert(data.error.includes('temporarily locked'));
    } else {
      // Attempts 6 & 7 MUST return lockout response
      assert([423, 429].includes(res.status), 'Expected 423 or 429 on post-lockout attempts');
      assert(data.error.includes('temporarily locked'));
    }
  }
  console.log('✓ Successfully demonstrated account lockout on 5th attempt and confirmed lockout responses on 6th & 7th attempts.\n');

  // 5. Per-IP Rate Limit Test
  console.log('[5/5] Testing Per-IP Rate Limiting (threshold 5 requests)...');
  let got429 = false;
  let rateLimitHeaders = null;
  for (let i = 1; i <= 8; i++) {
    const res = await fetch('http://localhost:3001/api/v1/catalogue', {
      headers: { 'x-test-ratelimit': 'true' }
    });
    const status = res.status;
    console.log(`Rate limit request #${i} -> Status: ${status}`);
    if (status === 429) {
      got429 = true;
      rateLimitHeaders = {
        retryAfter: res.headers.get('retry-after'),
        limit: res.headers.get('x-ratelimit-limit'),
        remaining: res.headers.get('x-ratelimit-remaining')
      };
      const json = await res.json();
      console.log('429 Response Body:', json);
      console.log('429 RateLimit Headers:', rateLimitHeaders);
      break;
    }
  }
  assert.strictEqual(got429, true, 'Expected 429 Too Many Requests within 8 rapid attempts');
  console.log('✓ Successfully triggered HTTP 429 Per-IP Rate Limit with Retry-After header.\n');

  console.log('==================================================');
  console.log('ALL API HARDENING TESTS PASSED WITH 100% SUCCESS!');
  console.log('==================================================');
  await prisma.$disconnect();
}

run().catch(err => {
  console.error('Test Failed:', err);
  process.exit(1);
});
