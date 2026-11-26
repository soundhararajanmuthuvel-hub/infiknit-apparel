const fs = require('fs');
const path = require('path');

function copyRecursiveSync(src, dest) {
  if (!fs.existsSync(src)) return;
  const exists = fs.existsSync(dest);
  const stats = exists && fs.statSync(dest);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

const webRoot = path.resolve(__dirname, '..');
const staticSrc = path.join(webRoot, '.next', 'static');
const publicSrc = path.join(webRoot, 'public');

const standaloneWebDir = path.join(webRoot, '.next', 'standalone', 'apps', 'web');
const standaloneRootDir = path.join(webRoot, '.next', 'standalone');

console.log('[standalone] Copying static assets and public directory into standalone distribution...');

// Copy into standalone apps/web
copyRecursiveSync(staticSrc, path.join(standaloneWebDir, '.next', 'static'));
copyRecursiveSync(publicSrc, path.join(standaloneWebDir, 'public'));

// Also copy into standalone root directory
copyRecursiveSync(staticSrc, path.join(standaloneRootDir, '.next', 'static'));
copyRecursiveSync(publicSrc, path.join(standaloneRootDir, 'public'));

console.log('[standalone] ✓ Static assets and public files successfully synchronized.');
