const fs = require('fs');
const path = require('path');

const targetDir = path.resolve('apps/web/public/catalog');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

async function run() {
  const homeHtml = fs.readFileSync('docs/stitch_home_clean.html', 'utf8');
  const catHtml = fs.readFileSync('docs/stitch_catalogue_clean.html', 'utf8');
  const combined = homeHtml + ' ' + catHtml;

  const urlRegex = /https:\/\/lh3\.googleusercontent\.com\/[^\s"'>]+/g;
  const matches = Array.from(new Set(combined.match(urlRegex) || []));
  console.log(`Found ${matches.length} unique Stitch asset URLs`);

  const manifest = {};
  for (let i = 0; i < matches.length; i++) {
    const url = matches[i];
    const filename = `stitch_asset_${i + 1}.jpg`;
    const destPath = path.join(targetDir, filename);

    try {
      console.log(`Downloading [${i + 1}/${matches.length}]: ${filename}...`);
      const res = await fetch(url);
      if (res.ok) {
        const buffer = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(destPath, buffer);
        manifest[url] = `/catalog/${filename}`;
        console.log(` -> Saved ${buffer.length} bytes`);
      } else {
        console.error(` -> Failed: ${res.status}`);
      }
    } catch (err) {
      console.error(` -> Error downloading ${url}:`, err.message);
    }
  }

  fs.writeFileSync('docs/stitch_asset_manifest.json', JSON.stringify(manifest, null, 2));
  console.log('Saved docs/stitch_asset_manifest.json with all local asset mappings');
}

run();
