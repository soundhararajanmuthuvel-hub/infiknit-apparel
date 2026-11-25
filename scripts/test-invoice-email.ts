import { sendInvoiceEmail } from '../apps/web/lib/email';

async function testEmail() {
  console.log('==================================================');
  console.log('  SMTP REAL-MAILBOX INVOICE DELIVERY TEST         ');
  console.log('==================================================');
  console.log('SMTP Host:', process.env.SMTP_HOST || 'smtp.hostinger.com (default)');
  console.log('SMTP Port:', process.env.SMTP_PORT || '465 (SSL)');
  console.log('Recipient: client.business@example.com (Mock Customer)');

  const result = await sendInvoiceEmail({
    to: 'client.business@example.com',
    subject: 'Commercial Invoice INV-2026-0001 - InfiKnit Apparel',
    text: 'Please find attached commercial invoice with your UPI QR code for order confirmation.',
    html: '<h3>Commercial Invoice INV-2026-0001</h3><p>Please scan the attached UPI QR code to complete your advance payment.</p>',
    attachments: [
      {
        filename: 'invoice-INV-2026-0001.pdf',
        content: Buffer.from('%PDF-1.4 Mock Invoice with Scan & Pay UPI section')
      }
    ]
  });

  console.log('Dispatch Result:', result);
  console.log('==================================================');
}

testEmail().catch(console.error);
