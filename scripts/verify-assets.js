async function check() {
  console.log('Testing asset responses from http://localhost:3001...');
  
  // 1. Check brand logo
  const logoRes = await fetch('http://localhost:3001/brand/logo.avif');
  console.log(`/brand/logo.avif -> Status: ${logoRes.status} (${logoRes.headers.get('content-type')})`);

  // 2. Fetch homepage and find all CSS / JS assets
  const homeRes = await fetch('http://localhost:3001/');
  console.log(`/ -> Status: ${homeRes.status}`);
  const html = await homeRes.text();

  const cssRegex = /href="(\/_next\/static\/css\/[^"]+\.css)"/g;
  let match;
  const cssUrls = [];
  while ((match = cssRegex.exec(html)) !== null) {
    cssUrls.push(match[1]);
  }

  console.log(`Found ${cssUrls.length} CSS files linked in homepage HTML:`);
  for (const u of cssUrls) {
    const res = await fetch(`http://localhost:3001${u}`);
    const text = await res.text();
    console.log(`  ${u} -> Status: ${res.status}, Size: ${text.length} bytes`);
  }

  const jsRegex = /src="(\/_next\/static\/chunks\/[^"]+\.js)"/g;
  const jsUrls = [];
  while ((match = jsRegex.exec(html)) !== null) {
    jsUrls.push(match[1]);
  }
  console.log(`\nFound ${jsUrls.length} JS chunk files linked in homepage HTML:`);
  for (const u of jsUrls.slice(0, 3)) {
    const res = await fetch(`http://localhost:3001${u}`);
    console.log(`  ${u} -> Status: ${res.status}`);
  }
}

check().catch(console.error);
