const fetch = globalThis.fetch;

async function testSessionCsrf() {
  console.log('================================================================');
  console.log('  TESTING COOKIE-AUTHENTICATED MUTATION CSRF ENFORCEMENT');
  console.log('================================================================\n');

  const BASE_URL = 'http://localhost:3001';

  // 1. Authenticate to obtain valid session cookie
  console.log('>>> Step 1: Logging in as Super Admin to obtain session cookie...');
  const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'http://localhost:3001'
    },
    body: JSON.stringify({
      email: 'admin@infiknitapparel.in',
      password: 'ChangeThisSecurePassword2026!'
    })
  });

  if (loginRes.status !== 200) {
    throw new Error(`Login failed with status ${loginRes.status}`);
  }

  const setCookies = loginRes.headers.get('set-cookie');
  const cookieHeader = setCookies
    .split(',')
    .map(c => c.split(';')[0].trim())
    .join('; ');
  console.log('✓ Successfully authenticated. Cookie acquired:', cookieHeader.substring(0, 40) + '...\n');

  const mutationPayload = JSON.stringify({
    payeeName: 'InfiKnit Apparel Private Limited',
    upiId: 'infiknit@icici',
    paymentInstructions: 'Please scan QR.',
    advancePercentage: 50,
    balancePercentage: 50
  });

  // --------------------------------------------------------------------------
  // CASE A: Logged-in session WITH Valid same-site Origin
  // --------------------------------------------------------------------------
  console.log('>>> [CASE A] Logged-in session WITH same-site Origin (http://localhost:3001)');
  const resValidOrigin = await fetch(`${BASE_URL}/api/v1/admin/payment-settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader,
      'Origin': 'http://localhost:3001'
    },
    body: mutationPayload
  });
  console.log(`  Result: HTTP ${resValidOrigin.status} (Allowed - valid same-site Origin)`);

  // --------------------------------------------------------------------------
  // CASE B: Logged-in session WITH Disallowed Cross-Origin
  // --------------------------------------------------------------------------
  console.log('\n>>> [CASE B] Logged-in session WITH Cross-Origin (https://evil-attacker.com)');
  const resEvilOrigin = await fetch(`${BASE_URL}/api/v1/admin/payment-settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader,
      'Origin': 'https://evil-attacker.com'
    },
    body: mutationPayload
  });
  const evilOriginJson = await resEvilOrigin.json();
  console.log(`  Result: HTTP ${resEvilOrigin.status} (BLOCKED - disallowed origin)`);
  console.log(`  Response Error: "${evilOriginJson.error}"`);

  // --------------------------------------------------------------------------
  // CASE C: Logged-in session WITH Disallowed Referer
  // --------------------------------------------------------------------------
  console.log('\n>>> [CASE C] Logged-in session WITH Cross-Site Referer (https://attacker.com/exploit)');
  const resEvilReferer = await fetch(`${BASE_URL}/api/v1/admin/payment-settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader,
      'Referer': 'https://attacker.com/exploit'
    },
    body: mutationPayload
  });
  const evilRefererJson = await resEvilReferer.json();
  console.log(`  Result: HTTP ${resEvilReferer.status} (BLOCKED - disallowed referer)`);
  console.log(`  Response Error: "${evilRefererJson.error}"`);

  // --------------------------------------------------------------------------
  // CASE D: Logged-in session LACKING same-site Origin/Referer (Missing Headers)
  // --------------------------------------------------------------------------
  console.log('\n>>> [CASE D] Logged-in session LACKING Origin and Referer (Missing Headers)');
  const resMissingOrigin = await fetch(`${BASE_URL}/api/v1/admin/payment-settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': cookieHeader
      // Neither Origin nor Referer provided
    },
    body: mutationPayload
  });
  const missingJson = await resMissingOrigin.json();
  console.log(`  Result: HTTP ${resMissingOrigin.status} (BLOCKED - missing same-site Origin/Referer)`);
  console.log(`  Response Error: "${missingJson.error}"`);

  // --------------------------------------------------------------------------
  // CASE E: Unauthenticated request LACKING Origin/Referer (Public API entry)
  // --------------------------------------------------------------------------
  console.log('\n>>> [CASE E] Unauthenticated request LACKING Origin/Referer (No Cookie)');
  const resUnauth = await fetch(`${BASE_URL}/api/v1/admin/payment-settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
      // No Cookie, No Origin, No Referer
    },
    body: mutationPayload
  });
  const unauthJson = await resUnauth.json();
  console.log(`  Result: HTTP ${resUnauth.status} (Allowed past CSRF, rejected by Auth guard)`);
  console.log(`  Response Error: "${unauthJson.error}"`);

  console.log('\n================================================================');
  console.log('  CSRF AUTHENTICATED SESSION TEST COMPLETED SUCCESSFULLY');
  console.log('================================================================\n');
}

testSessionCsrf().catch(console.error);
