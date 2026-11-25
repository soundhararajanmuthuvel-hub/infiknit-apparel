const fs = require('fs');
const path = require('path');

// Populate test files in storage/infiknit_uploads
const dirs = ['qr', 'techpacks', 'receipts'];
dirs.forEach(d => {
  const dirPath = path.join('storage/infiknit_uploads', d);
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
});

fs.writeFileSync('storage/infiknit_uploads/qr/infiknit_upi_qr.png', Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
fs.writeFileSync('storage/infiknit_uploads/techpacks/corporate_hoodie_techpack.pdf', Buffer.from('%PDF-1.4 Mock Techpack file for backup drill test'));
fs.writeFileSync('storage/infiknit_uploads/receipts/bank_utr_receipt_10293.jpg', Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]));
console.log('Real storage assets staged for backup drill.');
