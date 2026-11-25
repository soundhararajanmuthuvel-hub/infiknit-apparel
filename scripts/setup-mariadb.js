const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const targetZip = path.join(process.env.TEMP || 'C:\\Windows\\Temp', 'mariadb-11.4.5-winx64.zip');
const extractDir = 'C:\\mariadb';
const url = 'https://archive.mariadb.org/mariadb-11.4.5/winx64-packages/mariadb-11.4.5-winx64.zip';

async function downloadFile(fileUrl, outputPath) {
  console.log(`Downloading ${fileUrl} to ${outputPath}...`);
  return new Promise((resolve, reject) => {
    https.get(fileUrl, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadFile(res.headers.location, outputPath).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`Download failed with status ${res.statusCode}`));
      }
      const total = parseInt(res.headers['content-length'] || '0', 10);
      let downloaded = 0;
      const fileStream = fs.createWriteStream(outputPath);
      res.on('data', (chunk) => {
        downloaded += chunk.length;
        if (total > 0 && Math.random() < 0.05) {
          process.stdout.write(`\rProgress: ${(downloaded / 1024 / 1024).toFixed(1)} MB / ${(total / 1024 / 1024).toFixed(1)} MB (${Math.round((downloaded / total) * 100)}%)`);
        }
      });
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        console.log('\nDownload complete.');
        resolve();
      });
    }).on('error', reject);
  });
}

async function main() {
  if (!fs.existsSync(targetZip)) {
    await downloadFile(url, targetZip);
  } else {
    console.log(`Using cached zip at ${targetZip}`);
  }
  
  console.log(`Extracting to ${extractDir}...`);
  if (!fs.existsSync(extractDir)) {
    fs.mkdirSync(extractDir, { recursive: true });
  }
  
  execSync(`tar -xf "${targetZip}" -C "${extractDir}" --strip-components=1`, { stdio: 'inherit' });
  console.log('Extraction complete.');
  
  const binDir = path.join(extractDir, 'bin');
  console.log('Initializing MariaDB/MySQL data directory...');
  const dataDir = path.join(extractDir, 'data');
  if (!fs.existsSync(dataDir) || fs.readdirSync(dataDir).length === 0) {
    execSync(`"${path.join(binDir, 'mariadb-install-db.exe')}" --datadir="${dataDir}"`, { stdio: 'inherit' });
  }
  console.log('MariaDB setup finished.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
