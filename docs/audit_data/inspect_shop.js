const fs = require('fs');

if (fs.existsSync('shop.html')) {
  const html = fs.readFileSync('shop.html', 'utf8');
  const prods = [...html.matchAll(/<li[^>]*class=["'][^"']*product[^"']*["'][^>]*>([\s\S]*?)<\/li>/gi)];
  console.log('Shop products count:', prods.length);
  prods.slice(0, 10).forEach((p, i) => {
    const titleMatch = p[1].match(/<h2[^>]*class=["'][^"']*woocommerce-loop-product__title[^"']*["'][^>]*>(.*?)<\/h2>/i);
    const priceMatch = p[1].match(/<span[^>]*class=["'][^"']*woocommerce-Price-amount[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
    const title = titleMatch ? titleMatch[1].trim() : 'N/A';
    const price = priceMatch ? priceMatch[1].replace(/<[^>]+>/g, '').trim() : 'N/A';
    console.log(`Product ${i+1}: ${title} - Price: ${price}`);
  });
}
