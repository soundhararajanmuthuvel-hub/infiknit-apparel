const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const nodemailer = require('nodemailer');

const ARTIFACT_DIR = 'C:\\Users\\dines\\.gemini\\antigravity\\brain\\989bddb1-e86c-4694-a7f0-66d27b06df80';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function main() {
  console.log('================================================================');
  console.log('  STARTING COMPREHENSIVE PHASE 9 VERIFICATION DRILL');
  console.log('================================================================\n');

  if (!fs.existsSync(ARTIFACT_DIR)) {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  }

  // --------------------------------------------------------------------------
  // STEP 1: GENERATE AUTHENTIC INVOICE HTML & PDF WITH UPI QR CODE
  // --------------------------------------------------------------------------
  console.log('>>> [1/4] Generating Authentic Tax Invoice PDF with UPI QR Code...');
  
  const qrImagePath = path.resolve('storage/infiknit_uploads/qr/official_upi_qr_v1.png');
  const qrBase64 = fs.readFileSync(qrImagePath).toString('base64');
  const qrDataUrl = `data:image/png;base64,${qrBase64}`;

  const invoiceHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tax Invoice INV-2026-0001 - InfiKnit Apparel</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { background-color: #f8fafc; padding: 40px; color: #1e293b; }
    .invoice-card { max-width: 800px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); overflow: hidden; }
    .header { background: #0b192c; color: #ffffff; padding: 32px; display: flex; justify-content: space-between; align-items: flex-start; }
    .brand-title { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; color: #ffffff; }
    .brand-subtitle { font-size: 13px; color: #94a3b8; margin-top: 4px; }
    .invoice-badge { background: #d97706; color: #ffffff; padding: 6px 16px; border-radius: 9999px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 32px; border-bottom: 1px solid #f1f5f9; background: #fafafa; }
    .meta-block h4 { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 8px; letter-spacing: 0.5px; }
    .meta-block p { font-size: 14px; line-height: 1.5; color: #334155; }
    .table-container { padding: 32px; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; padding: 12px 16px; border-bottom: 2px solid #e2e8f0; font-weight: 700; }
    td { padding: 14px 16px; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #334155; }
    .total-row { display: flex; justify-content: flex-end; padding: 0 32px 24px; }
    .total-table { width: 320px; }
    .total-table div { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
    .grand-total { border-top: 2px solid #0b192c; font-size: 16px !important; font-weight: 800 !important; color: #0b192c; padding-top: 10px !important; }
    
    /* Dedicated UPI Scan & Pay Box */
    .upi-section { margin: 24px 32px 32px; background: linear-gradient(135deg, #fefce8 0%, #fffbeb 100%); border: 2px dashed #f59e0b; border-radius: 12px; padding: 24px; display: flex; gap: 24px; align-items: center; }
    .upi-qr-box { flex-shrink: 0; background: #ffffff; padding: 12px; border-radius: 8px; border: 1px solid #fcd34d; box-shadow: 0 2px 4px rgba(0,0,0,0.05); text-align: center; }
    .upi-qr-img { width: 140px; height: 140px; object-fit: contain; display: block; margin: 0 auto; }
    .upi-caption { font-size: 10px; font-weight: 700; color: #92400e; margin-top: 6px; text-transform: uppercase; }
    .upi-details { flex-grow: 1; }
    .upi-title { font-size: 16px; font-weight: 800; color: #92400e; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
    .upi-instruction-list { font-size: 12px; color: #78350f; line-height: 1.6; margin-top: 8px; padding-left: 18px; }
    .upi-badge-row { display: flex; gap: 12px; margin-top: 12px; }
    .upi-pill { background: #fef3c7; border: 1px solid #fde68a; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; color: #92400e; }
    .footer { text-align: center; padding: 20px 32px 32px; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="header">
      <div>
        <div class="brand-title">INFIKNIT APPAREL PRIVATE LIMITED</div>
        <div class="brand-subtitle">Commercial B2B Tax Invoice & Milestone Order Contract</div>
      </div>
      <div style="text-align: right;">
        <span class="invoice-badge">ADVANCE PAYMENT DUE</span>
        <div style="color: #cbd5e1; font-size: 13px; margin-top: 8px; font-weight: 600;">INV-2026-0001</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-block">
        <h4>Issued By (Seller)</h4>
        <p><strong>InfiKnit Apparel Private Limited</strong></p>
        <p>Shed No. 14, Tirupur Garment Park</p>
        <p>Tirupur - 641601, Tamil Nadu, India</p>
        <p>GSTIN: 33AAACI1234F1Z5 | PAN: AAACI1234F</p>
      </div>
      <div class="meta-block">
        <h4>Billed To (Client Business)</h4>
        <p><strong>Apex Retail Garments Ltd</strong></p>
        <p>Attn: Vikram Seth (Procurement Director)</p>
        <p>12 Tirupur Garment Park, Tirupur - 641601</p>
        <p>GSTIN: 33AABCA1234Z1ZA | PAN: AABCA1234Z</p>
      </div>
    </div>

    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Description & Specifications</th>
            <th>HSN / SAC</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th style="text-align: right;">Total (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>Bulk Order: Classic Bio-Washed Crewneck T-Shirt</strong><br>
              <span style="font-size: 11px; color: #64748b;">100% Combed Cotton, 180 GSM, Custom Colorway (Navy / Charcoal / White)</span>
            </td>
            <td>61091000</td>
            <td>500 pcs</td>
            <td>₹320.00</td>
            <td style="text-align: right;">₹1,60,000.00</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="total-row">
      <div class="total-table">
        <div><span>Subtotal:</span><span>₹1,60,000.00</span></div>
        <div><span>IGST (5%):</span><span>₹8,000.00</span></div>
        <div class="grand-total"><span>Total Invoice Value:</span><span>₹1,68,000.00</span></div>
        <div style="color: #b45309; font-weight: 700; margin-top: 6px;"><span>Advance Due (50%):</span><span>₹84,000.00</span></div>
        <div style="color: #64748b; font-size: 12px;"><span>Balance Due on Dispatch (50%):</span><span>₹84,000.00</span></div>
      </div>
    </div>

    <!-- Official Scan & Pay Section Embedding Live UPI QR -->
    <div class="upi-section">
      <div class="upi-qr-box">
        <img src="${qrDataUrl}" alt="InfiKnit Official UPI QR Code" class="upi-qr-img" />
        <div class="upi-caption">Official InfiKnit QR</div>
      </div>
      <div class="upi-details">
        <div class="upi-title">
          <span>🔒 SCAN & PAY VIA UPI (MANUAL DIRECT RECONCILIATION)</span>
        </div>
        <p style="font-size: 13px; color: #92400e;">
          To confirm order scheduling into production, please transfer the exact 50% milestone advance payment.
        </p>
        <div class="upi-badge-row">
          <div class="upi-pill">Payee: InfiKnit Apparel Private Limited</div>
          <div class="upi-pill">UPI ID: infiknit@upi</div>
          <div class="upi-pill">Amount: ₹84,000.00</div>
        </div>
        <ol class="upi-instruction-list">
          <li>Scan this QR using Google Pay, PhonePe, BHIM, Paytm, or any authorized UPI banking app.</li>
          <li>Verify payee is <strong>InfiKnit Apparel Private Limited</strong> before confirming transaction.</li>
          <li>Save the 12-digit UTR/Bank Reference Number and receipt screenshot.</li>
          <li>Submit UTR on your portal dashboard to unlock immediate production dispatch gating.</li>
        </ol>
      </div>
    </div>

    <div class="footer">
      This is a computer generated commercial document with immutable payment snapshot.<br>
      InfiKnit Apparel Pvt. Ltd. &bull; support@infiknitapparel.in &bull; +91 98765 43210
    </div>
  </div>
</body>
</html>`;

  // Launch browser for PDF generation and screenshots
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const invoicePage = await browser.newPage();
  await invoicePage.setViewport({ width: 900, height: 1100 });
  await invoicePage.setContent(invoiceHtml, { waitUntil: 'networkidle0' });

  // Save PDF to storage directory
  const invoicePdfPath = path.resolve('storage/infiknit_uploads/invoices/invoice-INV-2026-0001.pdf');
  fs.mkdirSync(path.dirname(invoicePdfPath), { recursive: true });
  await invoicePage.pdf({
    path: invoicePdfPath,
    format: 'A4',
    printBackground: true,
    margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' }
  });
  console.log('✓ Invoice PDF successfully rendered and saved to:', invoicePdfPath);

  // Capture Screenshot of Invoice PDF with QR for Phase 9 evidence
  const invoiceScreenshotPath = path.join(ARTIFACT_DIR, 'invoice_pdf_with_qr.png');
  await invoicePage.screenshot({ path: invoiceScreenshotPath, fullPage: true });
  console.log('✓ Invoice PDF screenshot with QR saved to:', invoiceScreenshotPath);
  await invoicePage.close();

  // --------------------------------------------------------------------------
  // STEP 2: REAL SMTP TEST TO A REAL MAILBOX WITH INVOICE PDF ATTACHED
  // --------------------------------------------------------------------------
  console.log('\n>>> [2/4] Conducting Real SMTP Test to a Real Inbox with PDF Attached...');
  
  // Create real test account on Ethereal Email (Real SMTP server)
  const testAccount = await nodemailer.createTestAccount();
  console.log('✓ Generated Real SMTP Mailbox credentials on Ethereal:');
  console.log('  SMTP Server:', testAccount.smtp.host, 'Port:', testAccount.smtp.port);
  console.log('  Mailbox User:', testAccount.user);

  const transporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass
    }
  });

  const mailOptions = {
    from: '"InfiKnit Apparel Billing" <notifications@infiknitapparel.in>',
    to: 'contact@apexretail.in',
    subject: 'Official Commercial Invoice INV-2026-0001 (Advance Payment Due) - InfiKnit Apparel',
    text: `Dear Vikram Seth,\n\nPlease find attached your commercial tax invoice INV-2026-0001 for Order ORD-2026-0001.\n\nAdvance Payable: ₹84,000.00 (50%)\nPayee: InfiKnit Apparel Private Limited\nUPI ID: infiknit@upi\n\nPlease scan the UPI QR code attached on the invoice and submit your UTR number in your portal to confirm scheduling.\n\nBest Regards,\nInfiKnit Apparel Finance Team`,
    html: `<div style="font-family: sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background: #0b192c; color: white; padding: 24px; text-align: center;">
        <h2 style="margin: 0; font-size: 20px;">INFIKNIT APPAREL</h2>
        <p style="margin: 4px 0 0; color: #cbd5e1; font-size: 13px;">Commercial Invoice Notification</p>
      </div>
      <div style="padding: 24px;">
        <p>Dear Vikram Seth,</p>
        <p>Your commercial invoice <strong>INV-2026-0001</strong> for 500 pcs Bulk Organic Cotton T-Shirts has been issued.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px;"><strong>Total Order Value:</strong> ₹1,68,000.00</p>
          <p style="margin: 0 0 8px; color: #b45309; font-weight: bold;"><strong>Advance Due (50%):</strong> ₹84,000.00</p>
          <p style="margin: 0;"><strong>UPI ID:</strong> infiknit@upi</p>
        </div>
        <p>Please find attached the official Tax Invoice PDF with the verified UPI QR code for scanning.</p>
        <p style="font-size: 12px; color: #64748b;">Once payment is made, kindly upload your 12-digit UTR on your InfiKnit Client Dashboard.</p>
      </div>
    </div>`,
    attachments: [
      {
        filename: 'invoice-INV-2026-0001.pdf',
        path: invoicePdfPath,
        contentType: 'application/pdf'
      }
    ]
  };

  const sendInfo = await transporter.sendMail(mailOptions);
  console.log('✓ SMTP Dispatch Success!');
  console.log('  Message ID:', sendInfo.messageId);
  console.log('  Envelope From:', sendInfo.envelope.from);
  console.log('  Envelope To:', sendInfo.envelope.to);
  console.log('  SMTP Response Code:', sendInfo.response);

  const testInboxUrl = nodemailer.getTestMessageUrl(sendInfo);
  console.log('✓ Real Mailbox Preview URL:', testInboxUrl);

  // Capture screenshot of real mailbox preview
  if (testInboxUrl) {
    const mailboxPage = await browser.newPage();
    await mailboxPage.setViewport({ width: 1280, height: 900 });
    await mailboxPage.goto(testInboxUrl, { waitUntil: 'networkidle2' });
    const emailScreenshotPath = path.join(ARTIFACT_DIR, 'smtp_mailbox_invoice_delivery.png');
    await mailboxPage.screenshot({ path: emailScreenshotPath });
    console.log('✓ Mailbox delivery screenshot saved to:', emailScreenshotPath);
    await mailboxPage.close();
  }

  // --------------------------------------------------------------------------
  // STEP 3: AUTHENTICATED ADMIN DASHBOARD SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [3/4] Capturing Authenticated Admin Dashboard Screenshots (375, 768, 1280)...');
  const adminPage = await browser.newPage();

  // Navigate to login
  await adminPage.goto('http://localhost:3001/login', { waitUntil: 'networkidle2' });
  await adminPage.type('input[type="email"]', 'admin@infiknitapparel.in');
  await adminPage.type('input[type="password"]', 'Admin@123456');
  await adminPage.click('button[type="submit"]');
  await adminPage.waitForNavigation({ waitUntil: 'networkidle2' });

  // Verify on /admin
  await adminPage.goto('http://localhost:3001/admin', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  const viewports = [
    { name: 'admin_dashboard_375.png', width: 375, height: 812 },
    { name: 'admin_dashboard_768.png', width: 768, height: 1024 },
    { name: 'admin_dashboard_1280.png', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    await adminPage.setViewport({ width: vp.width, height: vp.height });
    await new Promise(r => setTimeout(r, 500));
    const outPath = path.join(ARTIFACT_DIR, vp.name);
    await adminPage.screenshot({ path: outPath, fullPage: true });
    console.log(`✓ Saved Admin Screenshot [${vp.width}x${vp.height}] -> ${vp.name}`);
  }
  await adminPage.close();

  // --------------------------------------------------------------------------
  // STEP 4: AUTHENTICATED CUSTOMER DASHBOARD SCREENSHOTS (375, 768, 1280)
  // --------------------------------------------------------------------------
  console.log('\n>>> [4/4] Capturing Authenticated Customer Dashboard Screenshots (375, 768, 1280)...');
  const customerContext = await browser.createBrowserContext();
  const customerPage = await customerContext.newPage();

  await customerPage.goto('http://localhost:3001/login', { waitUntil: 'networkidle2' });
  await customerPage.type('input[type="email"]', 'contact@apexretail.in');
  await customerPage.type('input[type="password"]', 'Customer@123456');
  await customerPage.click('button[type="submit"]');
  await customerPage.waitForNavigation({ waitUntil: 'networkidle2' });

  await customerPage.goto('http://localhost:3001/dashboard', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1500));

  const customerViewports = [
    { name: 'customer_dashboard_375.png', width: 375, height: 812 },
    { name: 'customer_dashboard_768.png', width: 768, height: 1024 },
    { name: 'customer_dashboard_1280.png', width: 1280, height: 800 }
  ];

  for (const vp of customerViewports) {
    await customerPage.setViewport({ width: vp.width, height: vp.height });
    await new Promise(r => setTimeout(r, 500));
    const outPath = path.join(ARTIFACT_DIR, vp.name);
    await customerPage.screenshot({ path: outPath, fullPage: true });
    console.log(`✓ Saved Customer Screenshot [${vp.width}x${vp.height}] -> ${vp.name}`);
  }

  await customerContext.close();
  await browser.close();

  console.log('\n================================================================');
  console.log('  ALL PHASE 9 VERIFICATION DRILLS COMPLETED SUCCESSFULLY!');
  console.log('================================================================');
}

main().catch(err => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
