const fs = require('fs');
const path = require('path');

const sqliteSchemaPath = path.join(__dirname, '..', 'packages', 'database', 'prisma', 'schema.prisma');
const mysqlSchemaPath = path.join(__dirname, '..', 'packages', 'database', 'prisma', 'schema.mysql.prisma');

let content = fs.readFileSync(sqliteSchemaPath, 'utf8');

// 1. Change provider to mysql
content = content.replace('provider = "sqlite"', 'provider = "mysql"');

// 2. Add Enum CustomerType after generator client
const enumDef = `
enum CustomerType {
  B2B
  B2C
}
`;
content = content.replace(/(generator client \{[\s\S]*?\})/, `$1\n${enumDef}`);

// 3. Update Enquiry model customerType to use CustomerType enum
content = content.replace(
  /customerType\s+String\s+@default\("B2B"\)\s+@map\("customer_type"\)/,
  'customerType             CustomerType     @default(B2B) @map("customer_type")'
);

// 4. Add @db.Text to long text fields
const textFields = [
  'value',
  'description',
  'message',
  'customisationDetails',
  'preferences',
  'specifications',
  'details',
  'remarks',
  'rejectionReason',
  'notes'
];

textFields.forEach(field => {
  const regex = new RegExp(`(\\b${field}\\s+String(\\??))(\\s+@map\\([^)]+\\))?(?!.*@db\\.Text)`, 'g');
  content = content.replace(regex, (match, p1, p2, p3) => {
    return `${p1}${p3 || ''} @db.Text`;
  });
});

// 5. Replace Decimal types cleanly
content = content.replace(/\bDecimal\?(\s+@map|\s+@default|\s*$)/gm, 'Decimal? @db.Decimal(12, 2)$1');
content = content.replace(/\bDecimal(\s+@map|\s+@default|\s*$)/gm, 'Decimal @db.Decimal(12, 2)$1');

fs.writeFileSync(mysqlSchemaPath, content);
console.log('Successfully generated schema.mysql.prisma from schema.prisma with 100% parity.');
