const fs = require('fs');
const path = require('path');

const webRoot = path.resolve(__dirname, '..');
const staticSrc = path.join(webRoot, '.next', 'static');
const publicSrc = path.join(webRoot, 'public');

const standaloneWebDir = path.join(webRoot, '.next', 'standalone', 'apps', 'web');
const standaloneRootDir = path.join(webRoot, '.next', 'standalone');

console.log('[standalone] Copying static assets and public directory into standalone distribution...');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
}

// Copy into standalone apps/web
copyDir(staticSrc, path.join(standaloneWebDir, '.next', 'static'));
copyDir(publicSrc, path.join(standaloneWebDir, 'public'));

// Also copy into standalone root directory
copyDir(staticSrc, path.join(standaloneRootDir, '.next', 'static'));
copyDir(publicSrc, path.join(standaloneRootDir, 'public'));

console.log('[standalone] ✓ Static assets and public files successfully synchronized.');
