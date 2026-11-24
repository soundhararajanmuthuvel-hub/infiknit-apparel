const fs = require('fs');
const pdf = fs.readFileSync('Infinit-Logo.pdf');

// Find obj 9 stream
const startMarker = Buffer.from('9 0 obj');
const streamMarker = Buffer.from('stream\r\n');
const endStreamMarker = Buffer.from('\r\nendstream');

const objStart = pdf.indexOf(startMarker);
const streamStart = pdf.indexOf(Buffer.from('stream'), objStart);
// Look for where binary data starts (after \r\n or \n)
let dataStart = streamStart + 6;
if (pdf[dataStart] === 0x0a) dataStart += 1;
else if (pdf[dataStart] === 0x0d && pdf[dataStart+1] === 0x0a) dataStart += 2;

const endStreamPos = pdf.indexOf(Buffer.from('endstream'), dataStart);
let dataEnd = endStreamPos;
if (pdf[dataEnd - 1] === 0x0a) dataEnd--;
if (pdf[dataEnd - 1] === 0x0d) dataEnd--;

const imgBuffer = pdf.slice(dataStart, dataEnd);
fs.writeFileSync('extracted_logo.jpg', imgBuffer);
console.log('Saved extracted_logo.jpg, length:', imgBuffer.length);
