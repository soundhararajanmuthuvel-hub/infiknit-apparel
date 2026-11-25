const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const sqlPath = path.join(__dirname, '..', 'packages', 'database', 'prisma', 'mysql_migration.sql');
const mysqlBin = 'C:\\mariadb\\bin\\mysql.exe';

console.log('Reading migration SQL...');
const sql = fs.readFileSync(sqlPath, 'utf8');

console.log('Applying migration to database infiknit_apparel...');
execSync(`"${mysqlBin}" -u root -P 3306 infiknit_apparel`, {
  input: sql,
  stdio: ['pipe', 'inherit', 'inherit']
});

console.log('Listing all tables in infiknit_apparel:');
execSync(`"${mysqlBin}" -u root -P 3306 -e "USE infiknit_apparel; SHOW TABLES;"`, {
  stdio: 'inherit'
});
