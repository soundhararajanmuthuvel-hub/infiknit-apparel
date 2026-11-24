const fs = require('fs');

const products = JSON.parse(fs.readFileSync('wp_products.json', 'utf8'));
console.log('Total products in REST API:', products.length);
products.forEach((p, idx) => {
  console.log(`\n--- Product #${idx + 1} ---`);
  console.log('ID:', p.id);
  console.log('Title:', p.title ? p.title.rendered : '');
  console.log('Slug:', p.slug);
  console.log('Link:', p.link);
  console.log('Date:', p.date);
  console.log('Excerpt:', p.excerpt ? p.excerpt.rendered.replace(/<[^>]+>/g, '').trim() : '');
  console.log('Content snippet:', p.content ? p.content.rendered.replace(/<[^>]+>/g, '').trim().slice(0, 150) : '');
});
