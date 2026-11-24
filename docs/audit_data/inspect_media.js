const fs = require('fs');
const media = JSON.parse(fs.readFileSync('wp_media.json', 'utf8'));
console.log('Total media items:', media.length);
media.forEach((m, i) => {
  console.log(`\nMedia #${i+1}:`);
  console.log('Title:', m.title ? m.title.rendered : '');
  console.log('Source URL:', m.source_url);
  console.log('Mime type:', m.mime_type);
  console.log('Alt text:', m.alt_text);
  console.log('Media details:', m.media_details ? { width: m.media_details.width, height: m.media_details.height } : 'N/A');
});
