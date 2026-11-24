const fs = require('fs');
const pdf = fs.readFileSync('Infinit-Logo.pdf', 'utf8');

console.log('PDF Header:', pdf.slice(0, 50));
// Look for text, font names, color spaces in PDF
const fonts = [...pdf.matchAll(/\/FontName\s*\/([^\s\/>]+)/g)].map(m => m[1]);
console.log('PDF Fonts:', fonts);

const colorspaces = [...pdf.matchAll(/\/ColorSpace\s*\/([^\s\/>]+)/g)].map(m => m[1]);
console.log('PDF ColorSpaces:', colorspaces);

// Check strings in parentheses
const textSnippets = [...pdf.matchAll(/\(([^\(\)]{3,})\)/g)].map(m => m[1]);
console.log('PDF Text Snippets (sample):', textSnippets.slice(0, 20));
