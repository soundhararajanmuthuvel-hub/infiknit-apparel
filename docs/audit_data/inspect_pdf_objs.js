const fs = require('fs');
const pdf = fs.readFileSync('Infinit-Logo.pdf', 'latin1');

const objs = [...pdf.matchAll(/(\d+\s+\d+\s+obj[\s\S]*?endobj)/g)];
console.log('Total objects:', objs.length);
objs.forEach(o => {
  const head = o[0].slice(0, 200).replace(/\r?\n/g, ' ');
  console.log(head);
});
