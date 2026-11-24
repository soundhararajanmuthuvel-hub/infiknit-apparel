const fs = require('fs');
const html = fs.readFileSync('homepage.html', 'utf8');

// Nav items
const navMatches = [...html.matchAll(/<nav[^>]*>([\s\S]*?)<\/nav>/gi)];
console.log('Nav count:', navMatches.length);
navMatches.forEach((nav, idx) => {
  console.log(`\nNav #${idx+1}:`);
  const links = [...nav[1].matchAll(/<a[^>]*href=["']([^"']*)["'][^>]*>(.*?)<\/a>/gi)];
  links.forEach(l => console.log(`  - ${l[2].replace(/<[^>]+>/g, '').trim()} => ${l[1]}`));
});

// Logo element in HTML
const logoMatches = [...html.matchAll(/<img[^>]*src=["'][^"']*logo[^"']*["'][^>]*>/gi)];
console.log('\nLogo image tags:', logoMatches.map(m => m[0]));

// Palette/styles defined in inline style / block themes
const styleMatches = [...html.matchAll(/--wp--preset--color--([a-z0-9\-]+):\s*([^;]+);/gi)];
console.log('\nWP Palette Presets:');
const palette = {};
styleMatches.forEach(m => palette[m[1]] = m[2].trim());
console.log(palette);
