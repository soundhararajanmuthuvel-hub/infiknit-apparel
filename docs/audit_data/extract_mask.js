const fs = require('fs');
const zlib = require('zlib');

const pdf = fs.readFileSync('Infinit-Logo.pdf');
const str = pdf.toString('latin1');

const obj4Pos = str.indexOf('4 0 obj');
const sPos = str.indexOf('stream', obj4Pos);
let dStart = sPos + 6;
if (pdf[dStart] === 0x0a) dStart += 1;
else if (pdf[dStart] === 0x0d && pdf[dStart+1] === 0x0a) dStart += 2;
const ePos = str.indexOf('endstream', dStart);
let dEnd = ePos;
if (pdf[dEnd - 1] === 0x0a) dEnd--;
if (pdf[dEnd - 1] === 0x0d) dEnd--;

const streamBuf = pdf.slice(dStart, dEnd);
console.log('Stream buf len:', streamBuf.length);
try {
  const decomp = zlib.inflateSync(streamBuf);
  console.log('Decompressed SMask len:', decomp.length, 'Expected (1774*887):', 1774*887);
  fs.writeFileSync('smask.raw', decomp);
} catch (e) {
  console.log('Error inflating obj 4:', e.message);
}
