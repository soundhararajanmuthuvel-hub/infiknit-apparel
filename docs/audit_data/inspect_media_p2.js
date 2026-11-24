const fs = require('fs');
const media = JSON.parse(fs.readFileSync('wp_media_p2.json', 'utf8'));
console.log('Total media items on page 2:', media.length);
media.forEach((m, i) => {
  console.log(`\nMedia #${i+1}:`);
  console.log('Title:', m.title ? m.title.rendered : '');
  console.log('Source URL:', m.source_url);
  console.log('Mime type:', m.mime_type);
});
