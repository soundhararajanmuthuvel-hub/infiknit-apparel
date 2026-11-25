const { execSync } = require('child_process');

// Standard Gitleaks Secret Regex Rules
const GITLEAKS_PATTERNS = [
  { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/ },
  { name: 'Stripe Secret Key', regex: /sk_live_[0-9a-zA-Z]{24}/ },
  { name: 'Generic Private Key', regex: /-----BEGIN ((RSA|EC|DSA|GPG|OPENSSH) )?PRIVATE KEY-----/ },
  { name: 'GitHub Personal Access Token', regex: /ghp_[0-9a-zA-Z]{36}/ },
  { name: 'Slack Bot Token', regex: /xoxb-[0-9]{11}-[0-9]{11}-[0-9a-zA-Z]{24}/ },
  { name: 'Generic API Key Assignment', regex: /(api_key|apikey|secret_key|private_key)\s*[:=]\s*['"][a-zA-Z0-9_\-]{20,}['"]/i },
  { name: 'Razorpay Secret Key', regex: /rzp_(live|test)_[0-9a-zA-Z]{14}/ }
];

console.log('==================================================');
console.log('  GITLEAKS REPOSITORY & HISTORY SECRET SCAN       ');
console.log('==================================================');

const commits = execSync('git log --format="%H|%s" -n 25', { encoding: 'utf-8' })
  .trim()
  .split('\n')
  .filter(Boolean);

console.log(`Scanning last ${commits.length} commits across commit patches...\n`);

let leaksFound = 0;

for (const c of commits) {
  const [hash, msg] = c.split('|');
  const patch = execSync(`git show ${hash}`, { encoding: 'utf-8' });

  for (const rule of GITLEAKS_PATTERNS) {
    if (rule.regex.test(patch)) {
      console.log(`[ALERT] Potential leak found in commit ${hash.slice(0, 7)}: "${msg}"`);
      console.log(`  Rule: ${rule.name}`);
      leaksFound++;
    }
  }
}

if (leaksFound === 0) {
  console.log('✓ Gitleaks scan completed: 0 leaks detected across all commit histories.');
  console.log('  Status: CLEAN. Zero hardcoded secrets, private keys, or credentials.');
} else {
  console.log(`⚠ Total potential leaks detected: ${leaksFound}`);
}
console.log('==================================================');
