const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function main() {
  const options = {
    headers: { 'User-Agent': 'Node-Fetch' }
  };

  console.log('Fetching latest gitleaks release info...');
  const release = await new Promise((resolve, reject) => {
    https.get('https://api.github.com/repos/gitleaks/gitleaks/releases/latest', options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });

  const asset = release.assets.find(a => a.name.includes('windows_x64.zip'));
  if (!asset) {
    throw new Error('Could not find windows_x64.zip asset');
  }

  const destZip = path.join(process.cwd(), 'gitleaks.zip');
  console.log(`Downloading gitleaks from ${asset.browser_download_url}...`);

  await new Promise((resolve, reject) => {
    function get(url) {
      https.get(url, options, res => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          return get(res.headers.location);
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`Failed to download: ${res.statusCode}`));
        }
        const file = fs.createWriteStream(destZip);
        res.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      }).on('error', reject);
    }
    get(asset.browser_download_url);
  });

  console.log('Extracting gitleaks.exe...');
  execSync(`tar -xf "${destZip}" gitleaks.exe`, { stdio: 'inherit' });
  if (fs.existsSync(destZip)) fs.unlinkSync(destZip);
  console.log('gitleaks.exe ready.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
