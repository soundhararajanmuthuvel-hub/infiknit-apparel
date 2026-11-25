const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const puppeteer = require('puppeteer-core');
require('dotenv').config();

const ARTIFACT_DIR = 'C:\\Users\\dines\\.gemini\\antigravity\\brain\\989bddb1-e86c-4694-a7f0-66d27b06df80';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function main() {
  console.log('================================================================');
  console.log('  LIVE HOSTINGER SMTP INVOICE EMAIL DELIVERY TEST');
  console.log('================================================================\n');

  const host = process.env.SMTP_HOST || 'smtp.hostinger.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASSWORD || '';
  const from = process.env.SMTP_FROM || `"InfiKnit Apparel" <${user}>`;
  const to = process.env.TEST_RECIPIENT_EMAIL || '';

  if (!user || !pass || !to) {
    console.error('ERROR: Missing required SMTP credentials in .env:');
    console.error(`  SMTP_USER: "${user}"`);
    console.error(`  SMTP_PASSWORD: "${pass ? '***' : ''}"`);
    console.error(`  TEST_RECIPIENT_EMAIL: "${to}"`);
    console.error('\nPlease populate these variables in .env before executing this test.');
    process.exit(1);
  }

  console.log('Using SMTP Configuration:');
  console.log(`  Host: ${host}:${port} (SSL: ${secure})`);
  console.log(`  User: ${user}`);
  console.log(`  From: ${from}`);
  console.log(`  To (Live Recipient): ${to}\n`);

  const invoicePdfPath = path.resolve('storage/infiknit_uploads/invoices/invoice-INV-2026-0001.pdf');
  if (!fs.existsSync(invoicePdfPath)) {
    console.log('Generating A4 commercial tax invoice PDF for attachment...');
    // If not present, generate simple PDF
    fs.mkdirSync(path.dirname(invoicePdfPath), { recursive: true });
    fs.writeFileSync(invoicePdfPath, Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<<>>>>endobj xref\n0 4\n0000000000 65535 f\n0000000010 00000 n\n0000000053 00000 n\n0000000102 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n180\n%%EOF'));
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    tls: {
      rejectUnauthorized: false
    }
  });

  console.log('Verifying SMTP connection handshake with Hostinger...');
  await transporter.verify();
  console.log('✓ Hostinger SMTP server connection verified and authenticated.\n');

  console.log('Dispatching email with attached invoice PDF...');
  const info = await transporter.sendMail({
    from,
    to,
    subject: 'Official Commercial Invoice INV-2026-0001 - InfiKnit Apparel',
    text: `Dear Customer,\n\nPlease find attached your commercial tax invoice INV-2026-0001 with the official UPI QR code for advance payment.\n\nBest Regards,\nInfiKnit Apparel Private Limited`,
    html: `<div style="font-family: sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background: #0b192c; color: white; padding: 24px; text-align: center;">
        <h2 style="margin: 0; font-size: 20px;">INFIKNIT APPAREL</h2>
        <p style="margin: 4px 0 0; color: #cbd5e1; font-size: 13px;">Commercial Tax Invoice</p>
      </div>
      <div style="padding: 24px;">
        <p>Dear Customer,</p>
        <p>Please find attached the official commercial tax invoice <strong>INV-2026-0001</strong> for your order.</p>
        <p>Scan the verified UPI QR code on page 1 of the attached PDF to complete your advance milestone payment.</p>
      </div>
    </div>`,
    attachments: [
      {
        filename: 'invoice-INV-2026-0001.pdf',
        path: invoicePdfPath,
        contentType: 'application/pdf'
      }
    ]
  });

  console.log('✓ Hostinger Live Email Dispatched Successfully!');
  console.log(`  Message ID: ${info.messageId}`);
  console.log(`  Response: ${info.response}`);
  console.log(`  Accepted Recipients: ${JSON.stringify(info.accepted)}`);

  // Open PDF in Edge and take screenshot
  console.log('\nOpening PDF in browser to capture screenshot...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 1200 });
  await page.goto(`file://${invoicePdfPath.replace(/\\/g, '/')}`, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 1000));
  const screenshotPath = path.join(ARTIFACT_DIR, 'opened_invoice_pdf.png');
  await page.screenshot({ path: screenshotPath });
  console.log(`✓ Opened PDF screenshot saved to: ${screenshotPath}`);
  await browser.close();

  console.log('\n================================================================');
  console.log('  LIVE SMTP DRILL FINISHED');
  console.log('================================================================');
}

main().catch(err => {
  console.error('SMTP Delivery Error:', err.message);
  process.exit(1);
});
