const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const targets = [
  {
    name: 'Homepage',
    url: 'http://localhost:3001/',
    output: path.join(__dirname, '..', 'docs', 'lighthouse-homepage.json'),
    htmlOutput: path.join(__dirname, '..', 'docs', 'lighthouse-homepage.html')
  },
  {
    name: 'Sample Catalogue',
    url: 'http://localhost:3001/catalogue/sample',
    output: path.join(__dirname, '..', 'docs', 'lighthouse-sample-catalogue.json'),
    htmlOutput: path.join(__dirname, '..', 'docs', 'lighthouse-sample-catalogue.html')
  },
  {
    name: 'Bulk Catalogue',
    url: 'http://localhost:3001/catalogue/bulk',
    output: path.join(__dirname, '..', 'docs', 'lighthouse-bulk-catalogue.json'),
    htmlOutput: path.join(__dirname, '..', 'docs', 'lighthouse-bulk-catalogue.html')
  },
  {
    name: 'Product Detail (Classic Crewneck)',
    url: 'http://localhost:3001/catalogue/classic-crewneck-tshirt-sample',
    output: path.join(__dirname, '..', 'docs', 'lighthouse-product-detail.json'),
    htmlOutput: path.join(__dirname, '..', 'docs', 'lighthouse-product-detail.html')
  }
];

const resultsSummary = [];

for (const target of targets) {
  console.log(`\nRunning Lighthouse audit for: ${target.name} (${target.url})...`);
  try {
    execSync(
      `npx lighthouse "${target.url}" --chrome-flags="--headless --no-sandbox --disable-gpu" --output=json,html --output-path="${target.output.replace('.json', '')}" --quiet`,
      { stdio: 'inherit' }
    );
    
    // Read JSON output
    const jsonPath = target.output.replace('.json', '.report.json');
    if (fs.existsSync(jsonPath)) {
      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      const categories = data.categories;
      const perf = Math.round((categories.performance?.score || 0) * 100);
      const a11y = Math.round((categories.accessibility?.score || 0) * 100);
      const bp = Math.round((categories['best-practices']?.score || 0) * 100);
      const seo = Math.round((categories.seo?.score || 0) * 100);
      
      console.log(`Scores for ${target.name}:`);
      console.log(`  Performance:    ${perf}`);
      console.log(`  Accessibility:  ${a11y}`);
      console.log(`  Best Practices: ${bp}`);
      console.log(`  SEO:            ${seo}`);
      
      resultsSummary.push({
        page: target.name,
        url: target.url,
        performance: perf,
        accessibility: a11y,
        bestPractices: bp,
        seo: seo
      });
    }
  } catch (err) {
    console.error(`Error running audit for ${target.name}:`, err.message);
  }
}

fs.writeFileSync(
  path.join(__dirname, '..', 'docs', 'lighthouse-summary.json'),
  JSON.stringify(resultsSummary, null, 2)
);
console.log('\nAll Lighthouse audits completed successfully.');
