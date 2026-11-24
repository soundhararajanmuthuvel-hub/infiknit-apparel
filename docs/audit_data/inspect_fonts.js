const fs = require('fs');
const html = fs.readFileSync('homepage.html', 'utf8');

const fontFamilies = [...html.matchAll(/--wp--preset--font-family--([a-z0-9\-]+):\s*([^;]+);/gi)];
console.log('WP Font Presets:');
fontFamilies.forEach(m => console.log(`${m[1]}: ${m[2].trim()}`));
