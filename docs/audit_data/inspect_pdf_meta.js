const fs = require('fs');
const pdf = fs.readFileSync('Infinit-Logo.pdf');

// Search for /Title, /Author, /Creator, /Producer, /CreationDate, /ModDate
const str = pdf.toString('latin1');
const infoMatches = [...str.matchAll(/\/([A-Z][a-zA-Z]+)\s*(\([^)]+\)|<[^>]+>)/g)];
console.log('PDF Metadata matches:');
infoMatches.forEach(m => console.log(`  ${m[1]}: ${m[2]}`));

// Search for XML packet (XMP metadata)
const xmpMatch = str.match(/<x:xmpmeta[\s\S]*?<\/x:xmpmeta>/);
if (xmpMatch) {
  console.log('\nXMP Metadata found:');
  const xmp = xmpMatch[0];
  const creatorMatch = xmp.match(/<dc:creator>[\s\S]*?<\/dc:creator>/);
  const titleMatch = xmp.match(/<dc:title>[\s\S]*?<\/dc:title>/);
  const descMatch = xmp.match(/<dc:description>[\s\S]*?<\/dc:description>/);
  console.log('Creator:', creatorMatch ? creatorMatch[0] : 'N/A');
  console.log('Title:', titleMatch ? titleMatch[0] : 'N/A');
  console.log('Description:', descMatch ? descMatch[0] : 'N/A');
} else {
  console.log('No XMP packet found');
}
