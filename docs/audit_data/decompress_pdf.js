const fs = require('fs');
const zlib = require('zlib');

const buf = fs.readFileSync('Infinit-Logo.pdf');
const str = buf.toString('latin1');

const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
let match;
let i = 0;
while ((match = streamRegex.exec(str)) !== null) {
  i++;
  const streamData = buf.slice(match.index + match[0].indexOf('\n') + 1, match.index + match[0].lastIndexOf('endstream'));
  try {
    const decompressed = zlib.inflateSync(streamData).toString('utf8');
    console.log(`\nStream #${i} (length ${decompressed.length}):`);
    console.log(decompressed.slice(0, 1000));
  } catch (e) {
    console.log(`Stream #${i} failed to inflate:`, e.message);
  }
}
