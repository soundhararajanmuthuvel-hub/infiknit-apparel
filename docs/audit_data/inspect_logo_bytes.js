const fs = require('fs');
const buf = fs.readFileSync('logo.avif');
console.log('Size:', buf.length);
console.log('Header (hex):', buf.slice(0, 32).toString('hex'));
console.log('Header (ascii):', buf.slice(0, 64).toString('ascii').replace(/[^\x20-\x7E]/g, '.'));
