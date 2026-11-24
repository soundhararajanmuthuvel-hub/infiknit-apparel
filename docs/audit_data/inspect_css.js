const fs = require('fs');
const html = fs.readFileSync('homepage.html', 'utf8');

const bodyMatch = html.match(/body\s*\{([^}]+)\}/i);
console.log('Body styles:', bodyMatch ? bodyMatch[1] : 'none');

const h1Match = html.match(/h1\s*\{([^}]+)\}/i);
console.log('H1 styles:', h1Match ? h1Match[1] : 'none');

const wpGlobal = html.match(/<style id='wp-block-library-inline-css'>([\s\S]*?)<\/style>/i) || html.match(/<style id='global-styles-inline-css'>([\s\S]*?)<\/style>/i);
if (wpGlobal) {
  const globalCss = wpGlobal[1];
  const bodyRule = globalCss.match(/body\{([^}]+)\}/);
  console.log('Global CSS body rule:', bodyRule ? bodyRule[1] : 'none');
  const hRules = [...globalCss.matchAll(/(h[1-6]\{[^}]+\})/g)];
  console.log('Heading rules:', hRules.map(m => m[1]));
}
