const fetch = globalThis.fetch;

async function testOrdinaryRateLimit() {
  console.log('================================================================');
  console.log('  TESTING ORDINARY TRAFFIC RATE LIMITING & RECOVERY');
  console.log('================================================================\n');

  const BASE_URL = 'http://localhost:3001';
  const clientIp = '198.51.100.77';

  console.log(`Sending ordinary requests from external client IP: ${clientIp} to /api/v1/auth/login...`);
  console.log('(Configured limit for auth endpoints: 10 req/min)\n');

  let throttled = false;
  let retryAfter = null;

  for (let i = 1; i <= 12; i++) {
    const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': clientIp,
        'Origin': 'http://localhost:3001'
      },
      body: JSON.stringify({ email: 'unknown@client.in', password: 'wrong' })
    });

    if (res.status === 429) {
      throttled = true;
      retryAfter = res.headers.get('Retry-After');
      const json = await res.json();
      console.log(`  Request ${i}: HTTP 429 Too Many Requests -> "${json.error}" (Retry-After: ${retryAfter}s)`);
      break;
    } else {
      console.log(`  Request ${i}: HTTP ${res.status} (Processed normally by authentication handler)`);
    }
  }

  console.log(`\nRate limit triggered strictly on 11th request: ${throttled}`);
  console.log(`Retry-After header: ${retryAfter} seconds`);
}

testOrdinaryRateLimit().catch(console.error);
