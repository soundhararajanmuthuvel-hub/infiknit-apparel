const fetch = globalThis.fetch;

async function run() {
  console.log('================================================================');
  console.log('  TESTING CSRF WITH MISSING ORIGIN & RATE-LIMIT POST-RESTART');
  console.log('================================================================\n');

  const BASE_URL = 'http://localhost:3001';

  // --------------------------------------------------------------------------
  // TEST 1: CSRF WITH MISSING ORIGIN
  // --------------------------------------------------------------------------
  console.log('>>> [1/3] POST request with Allowed Origin (http://localhost:3001)');
  const resAllowed = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'http://localhost:3001'
    },
    body: JSON.stringify({ email: 'test@example.com', password: 'wrong' })
  });
  console.log(`  Status: ${resAllowed.status} (Allowed past CSRF check)`);

  console.log('\n>>> [2/3] POST request with Disallowed Cross-Origin (https://evil-attacker.com)');
  const resBlocked = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://evil-attacker.com'
    },
    body: JSON.stringify({ email: 'test@example.com', password: 'wrong' })
  });
  const blockedJson = await resBlocked.json();
  console.log(`  Status: ${resBlocked.status} (Blocked by CSRF middleware)`);
  console.log(`  Response Error:`, blockedJson.error);

  console.log('\n>>> [3/3] POST request with MISSING Origin (no Origin, no Referer headers)');
  const resMissingOrigin = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
      // No Origin, No Referer
    },
    body: JSON.stringify({ email: 'test@example.com', password: 'wrong' })
  });
  console.log(`  Status: ${resMissingOrigin.status} (Handled by middleware)`);
  const missingJson = await resMissingOrigin.json();
  console.log(`  Response:`, missingJson);

  // --------------------------------------------------------------------------
  // TEST 2: RATE LIMIT RECOVERY & BEHAVIOR
  // --------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log('  RATE LIMIT BEHAVIOR');
  console.log('================================================================\n');

  console.log('Sending burst requests with x-test-ratelimit header to trigger 429...');
  let triggered429 = false;
  let retryAfterHeader = null;

  for (let i = 1; i <= 8; i++) {
    const res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
      headers: {
        'x-test-ratelimit': 'true',
        'x-forwarded-for': '203.0.113.195'
      }
    });
    if (res.status === 429) {
      triggered429 = true;
      retryAfterHeader = res.headers.get('Retry-After');
      console.log(`  Attempt ${i}: HTTP 429 Too Many Requests (Retry-After: ${retryAfterHeader}s)`);
      break;
    } else {
      console.log(`  Attempt ${i}: HTTP ${res.status}`);
    }
  }

  console.log(`\nRate limit triggered: ${triggered429}`);
  console.log(`Retry-After window: ${retryAfterHeader} seconds`);
}

run().catch(console.error);
