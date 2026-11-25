const fs = require('fs');
const html = fs.readFileSync('localhost_2026-11-26_00-23-30.report.html', 'utf8');
const match = html.match(/window\.__LIGHTHOUSE_JSON__ = (\{.*?\});<\/script>/s);
if (match) {
  const data = JSON.parse(match[1]);
  const cats = data.categories;
  console.log('==================================================');
  console.log('  LIGHTHOUSE AUDIT SCORES (http://localhost:3001) ');
  console.log('==================================================');
  for (const k in cats) {
    console.log(`${cats[k].title.padEnd(20)}: ${Math.round(cats[k].score * 100)} / 100`);
  }
  console.log('--------------------------------------------------');
  console.log('Core Web Vitals:');
  console.log('First Contentful Paint (FCP):', data.audits['first-contentful-paint']?.displayValue);
  console.log('Largest Contentful Paint (LCP):', data.audits['largest-contentful-paint']?.displayValue);
  console.log('Cumulative Layout Shift (CLS):', data.audits['cumulative-layout-shift']?.displayValue);
  console.log('Total Blocking Time (TBT):', data.audits['total-blocking-time']?.displayValue);
  console.log('Speed Index:', data.audits['speed-index']?.displayValue);
  console.log('==================================================');
} else {
  console.log('Could not find Lighthouse JSON in report');
}
