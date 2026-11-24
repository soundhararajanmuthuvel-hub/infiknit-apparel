const fs = require('fs');

const html = fs.readFileSync('homepage.html', 'utf8');

// Title
const titleMatch = html.match(/<title>(.*?)<\/title>/i);
console.log('Title:', titleMatch ? titleMatch[1] : 'None');

// Images
const imgs = [...html.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
console.log('Total Images:', imgs.length);
console.log('Sample Images:', imgs.slice(0, 10));

// Logos
const logos = imgs.filter(img => /logo/i.test(img));
console.log('Logo matches:', logos);

// Colors in styles
const hexColors = [...new Set(html.match(/#[0-9a-fA-F]{6}\b/g) || [])];
console.log('Hex Colors:', hexColors);

// Fonts
const fontMatches = [...new Set([...html.matchAll(/font-family:\s*([^;}"']+)/gi)].map(m => m[1].trim()))];
console.log('Fonts:', fontMatches);

// Headings
const headings = [...html.matchAll(/<h[1-4][^>]*>(.*?)<\/h[1-4]>/gis)].map(m => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean);
console.log('Headings:', headings);

// Contact / Footer
const footers = [...html.matchAll(/<footer[^>]*>(.*?)<\/footer>/gis)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
console.log('Footer text:', footers);

// Phone / Email / Address regex
const emails = [...new Set(html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])];
const phones = [...new Set(html.match(/(?:\+91|0)?[6-9]\d{9}/g) || [])];
console.log('Emails:', emails);
console.log('Phones:', phones);
