import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export interface ProformaPdfData {
  documentType?: 'INVOICE' | 'PROFORMA';
  invoiceNumber: string;
  issuedAt: Date;
  poNumber?: string | null;
  customerName: string;
  companyName: string;
  customerEmail: string;
  customerPhone?: string | null;
  customerGstin?: string | null;
  customerAddress?: string | null;
  items: Array<{
    description: string;
    hsn?: string | null;
    quantity: number;
    rate: number;
    amount: number;
  }>;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  advancePercentage: number;
  balancePercentage: number;
  upiPayeeName?: string | null;
  upiId?: string | null;
  paymentInstructions?: string | null;
}

export function generateProformaPdf(data: ProformaPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    const logoPath = path.resolve(process.cwd(), 'public/brand/logo.png');
    if (fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, 40, 35, { width: 90 });
      } catch {
        // Fallback to text if logo format is unsupported
      }
    }

    const isProforma = data.documentType === 'PROFORMA';
    doc.fontSize(18).fillColor('#101F30').text('INFIKNIT APPARELS', 145, 40);
    doc.fontSize(9).fillColor('#4B5563').text('B2B Knitted Apparel & Uniform Manufacturing', 145, 62);
    doc.fontSize(14).fillColor('#101F30').text(isProforma ? 'PROFORMA INVOICE' : 'TAX INVOICE', 400, 40, { align: 'right' });
    doc.fontSize(9).fillColor('#4B5563')
      .text(`${isProforma ? 'PI No' : 'Invoice No'}: ${data.invoiceNumber}`, 400, 60, { align: 'right' })
      .text(`Date: ${data.issuedAt.toISOString().slice(0, 10)}`, 400, 73, { align: 'right' });
    if (data.poNumber) {
      doc.text(`PO / Order Ref: ${data.poNumber}`, 400, 86, { align: 'right' });
    }

    doc.moveTo(40, 105).lineTo(555, 105).strokeColor('#C9A04B').lineWidth(1.5).stroke();

    // Customer Details
    let y = 120;
    doc.fontSize(10).fillColor('#101F30').text('Bill To:', 40, y);
    y += 15;
    doc.fontSize(9).fillColor('#111827').text(data.companyName || data.customerName, 40, y);
    y += 13;
    doc.fillColor('#4B5563').text(`Attn: ${data.customerName} | ${data.customerEmail}`, 40, y);
    if (data.customerPhone) {
      y += 12;
      doc.text(`Phone: ${data.customerPhone}`, 40, y);
    }
    if (data.customerGstin) {
      y += 12;
      doc.text(`GSTIN: ${data.customerGstin}`, 40, y);
    }
    if (data.customerAddress) {
      y += 12;
      doc.text(data.customerAddress, 40, y, { width: 320 });
    }

    // Items Table
    y = Math.max(y + 28, 215);
    doc.rect(40, y, 515, 22).fill('#101F30');
    doc.fillColor('#FFFFFF').fontSize(9)
      .text('Description', 48, y + 6)
      .text('HSN', 270, y + 6)
      .text('Qty', 330, y + 6, { width: 50, align: 'right' })
      .text('Rate', 390, y + 6, { width: 70, align: 'right' })
      .text('Amount', 470, y + 6, { width: 75, align: 'right' });
    y += 24;

    doc.fillColor('#111827');
    for (const item of data.items) {
      doc.text(item.description, 48, y, { width: 215 });
      doc.text(item.hsn || '-', 270, y);
      doc.text(String(item.quantity), 330, y, { width: 50, align: 'right' });
      doc.text(`INR ${item.rate.toFixed(2)}`, 390, y, { width: 70, align: 'right' });
      doc.text(`INR ${item.amount.toFixed(2)}`, 470, y, { width: 75, align: 'right' });
      y += 20;
    }

    doc.moveTo(40, y + 4).lineTo(555, y + 4).strokeColor('#E5E7EB').lineWidth(1).stroke();
    y += 14;

    // Totals
    doc.fontSize(9).fillColor('#4B5563')
      .text('Subtotal:', 370, y, { width: 90, align: 'right' })
      .fillColor('#111827')
      .text(`INR ${data.subtotal.toFixed(2)}`, 470, y, { width: 75, align: 'right' });
    y += 15;
    doc.fillColor('#4B5563')
      .text('Tax:', 370, y, { width: 90, align: 'right' })
      .fillColor('#111827')
      .text(`INR ${data.taxAmount.toFixed(2)}`, 470, y, { width: 75, align: 'right' });
    y += 16;
    doc.fontSize(11).fillColor('#101F30')
      .text('Grand Total:', 370, y, { width: 90, align: 'right' })
      .text(`INR ${data.grandTotal.toFixed(2)}`, 470, y, { width: 75, align: 'right' });

    // Payment / UPI Details (only if configured)
    y += 30;
    if (data.upiId || data.paymentInstructions) {
      doc.fontSize(10).fillColor('#101F30').text('Payment Instructions', 40, y);
      y += 14;
      doc.fontSize(9).fillColor('#4B5563');
      if (data.upiPayeeName) {
        doc.text(`Payee: ${data.upiPayeeName}`, 40, y);
        y += 12;
      }
      if (data.upiId) {
        doc.text(`UPI ID: ${data.upiId}`, 40, y);
        y += 12;
      }
      if (data.paymentInstructions) {
        doc.text(data.paymentInstructions, 40, y, { width: 515 });
        y += 18;
      }
    }

    // Terms & Signature
    y += 12;
    doc.fontSize(9).fillColor('#101F30').text('Terms & Conditions', 40, y);
    y += 13;
    doc.fontSize(8).fillColor('#4B5563')
      .text(`Payment Split: ${data.advancePercentage}% Advance, ${data.balancePercentage}% Balance.`, 40, y)
      .text('Please share your Purchase Order or written acceptance to proceed.', 40, y + 12);

    doc.fontSize(9).fillColor('#101F30').text('For InfiKnit Apparels', 400, y + 40, { align: 'right' });
    doc.fontSize(8).fillColor('#6B7280').text('Authorized Signatory', 400, y + 68, { align: 'right' });

    doc.end();
  });
}
