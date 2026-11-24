const fs = require('fs');
const zlib = require('zlib');
const pdf = fs.readFileSync('Infinit-Logo.pdf');
const str = pdf.toString('latin1');

const streamStart = str.indexOf('12 0 obj');
const sPos = str.indexOf('stream', streamStart);
const ePos = str.indexOf('endstream', sPos);
const content = str.slice(sPos + 6, ePos).trim();
console.log('Stream 12 (direct text):', content);
