export function escapeHtml(input: string | null | undefined): string {
  if (!input) return '';
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ProformaEmailData {
  customerName: string;
  businessName: string;
  piNumber: string;
  issueDate: string;
  dueDate?: string;
  quotationNumber?: string;
  orderNumber?: string;
  grandTotal: string;
  paymentTerms?: string;
  paymentInstructions?: string;
  dashboardUrl: string;
}

export interface TaxInvoiceEmailData {
  customerName: string;
  businessName: string;
  invoiceNumber: string;
  invoiceDate: string;
  orderNumber?: string;
  subtotal: string;
  gstAmount: string;
  grandTotal: string;
  verifiedPaid?: string;
  outstandingBalance?: string;
  dashboardUrl: string;
}

function wrapEmailLayout(title: string, badge: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#F6F3ED;font-family:Arial,Helvetica,sans-serif;color:#263445;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F6F3ED;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5E0D5;border-radius:4px;overflow:hidden;">
          <tr>
            <td style="background-color:#101E30;padding:24px 28px;border-bottom:3px solid #D6AF68;">
              <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#D6AF68;font-weight:bold;">InfiKnit Apparel</p>
              <h1 style="margin:6px 0 0;font-size:20px;color:#FFFFFF;font-weight:bold;">${escapeHtml(title)}</h1>
              <p style="margin:6px 0 0;font-size:11px;color:#D6AF68;font-weight:bold;">${escapeHtml(badge)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#F6F3ED;padding:16px 28px;border-top:1px solid #E5E0D5;font-size:11px;color:#64748B;">
              InfiKnit Apparel &bull; Tirupur, Tamil Nadu, India<br/>
              This is an automated commercial notification. Please do not reply directly to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderProformaInvoiceEmail(data: ProformaEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = `InfiKnit Apparel | Proforma Invoice ${data.piNumber}`;
  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;">Dear <strong>${escapeHtml(data.customerName)}</strong> (${escapeHtml(data.businessName)}),</p>
    <p style="margin:0 0 16px;font-size:13px;line-height:1.6;">
      Please find attached your Proforma Invoice <strong>${escapeHtml(data.piNumber)}</strong>.
    </p>
    <div style="background-color:#FEF3C7;border-left:4px solid #D6AF68;padding:10px 14px;margin:0 0 18px;font-size:12px;font-weight:bold;color:#101E30;">
      PROFORMA INVOICE &ndash; NOT A TAX INVOICE
    </div>
    <table role="presentation" width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:13px;margin-bottom:20px;border:1px solid #E5E0D5;">
      <tr style="background-color:#F6F3ED;"><td style="color:#64748B;">PI Number</td><td align="right"><strong>${escapeHtml(data.piNumber)}</strong></td></tr>
      <tr><td style="color:#64748B;">Issue Date</td><td align="right">${escapeHtml(data.issueDate)}</td></tr>
      ${data.dueDate ? `<tr style="background-color:#F6F3ED;"><td style="color:#64748B;">Due Date</td><td align="right">${escapeHtml(data.dueDate)}</td></tr>` : ''}
      ${data.quotationNumber ? `<tr><td style="color:#64748B;">Quotation Ref</td><td align="right">${escapeHtml(data.quotationNumber)}</td></tr>` : ''}
      ${data.orderNumber ? `<tr style="background-color:#F6F3ED;"><td style="color:#64748B;">Order Ref</td><td align="right">${escapeHtml(data.orderNumber)}</td></tr>` : ''}
      <tr><td style="color:#101E30;font-weight:bold;border-top:1px solid #E5E0D5;">Grand Total</td><td align="right" style="color:#101E30;font-weight:bold;border-top:1px solid #E5E0D5;">${escapeHtml(data.grandTotal)}</td></tr>
    </table>
    ${data.paymentTerms ? `<p style="margin:0 0 10px;font-size:12px;"><strong>Payment Terms:</strong> ${escapeHtml(data.paymentTerms)}</p>` : ''}
    ${data.paymentInstructions ? `<p style="margin:0 0 18px;font-size:12px;"><strong>Payment Instructions:</strong> ${escapeHtml(data.paymentInstructions)}</p>` : ''}
    <p style="margin:20px 0 0;">
      <a href="${escapeHtml(data.dashboardUrl)}" style="display:inline-block;background-color:#101E30;color:#FFFFFF;text-decoration:none;padding:11px 20px;border-radius:4px;font-size:13px;font-weight:bold;">View Proforma Invoice in Portal</a>
    </p>
  `;

  const text = `Dear ${data.customerName} (${data.businessName}),\n\nPROFORMA INVOICE - NOT A TAX INVOICE\nPI Number: ${data.piNumber}\nIssue Date: ${data.issueDate}\nGrand Total: ${data.grandTotal}\n\nView in Portal: ${data.dashboardUrl}\n\nRegards,\nInfiKnit Apparel`;

  return {
    subject,
    html: wrapEmailLayout(`Proforma Invoice ${data.piNumber}`, 'PROFORMA INVOICE – NOT A TAX INVOICE', bodyHtml),
    text
  };
}

export function renderTaxInvoiceEmail(data: TaxInvoiceEmailData): {
  subject: string;
  html: string;
  text: string;
} {
  const subject = `InfiKnit Apparel | Tax Invoice ${data.invoiceNumber}`;
  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;">Dear <strong>${escapeHtml(data.customerName)}</strong> (${escapeHtml(data.businessName)}),</p>
    <p style="margin:0 0 16px;font-size:13px;line-height:1.6;">
      Please find attached your Final Tax Invoice <strong>${escapeHtml(data.invoiceNumber)}</strong>.
    </p>
    <table role="presentation" width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:13px;margin-bottom:20px;border:1px solid #E5E0D5;">
      <tr style="background-color:#F6F3ED;"><td style="color:#64748B;">Invoice Number</td><td align="right"><strong>${escapeHtml(data.invoiceNumber)}</strong></td></tr>
      <tr><td style="color:#64748B;">Invoice Date</td><td align="right">${escapeHtml(data.invoiceDate)}</td></tr>
      ${data.orderNumber ? `<tr style="background-color:#F6F3ED;"><td style="color:#64748B;">Order Ref</td><td align="right">${escapeHtml(data.orderNumber)}</td></tr>` : ''}
      <tr><td style="color:#64748B;">Subtotal</td><td align="right">${escapeHtml(data.subtotal)}</td></tr>
      <tr style="background-color:#F6F3ED;"><td style="color:#64748B;">GST</td><td align="right">${escapeHtml(data.gstAmount)}</td></tr>
      <tr><td style="color:#101E30;font-weight:bold;border-top:1px solid #E5E0D5;">Grand Total</td><td align="right" style="color:#101E30;font-weight:bold;border-top:1px solid #E5E0D5;">${escapeHtml(data.grandTotal)}</td></tr>
      ${data.verifiedPaid ? `<tr style="background-color:#F6F3ED;"><td style="color:#047857;">Verified Paid</td><td align="right" style="color:#047857;font-weight:bold;">${escapeHtml(data.verifiedPaid)}</td></tr>` : ''}
      ${data.outstandingBalance ? `<tr><td style="color:#B45309;">Outstanding Balance</td><td align="right" style="color:#B45309;font-weight:bold;">${escapeHtml(data.outstandingBalance)}</td></tr>` : ''}
    </table>
    <p style="margin:20px 0 0;">
      <a href="${escapeHtml(data.dashboardUrl)}" style="display:inline-block;background-color:#101E30;color:#FFFFFF;text-decoration:none;padding:11px 20px;border-radius:4px;font-size:13px;font-weight:bold;">View Tax Invoice in Portal</a>
    </p>
  `;

  const text = `Dear ${data.customerName} (${data.businessName}),\n\nFinal Tax Invoice: ${data.invoiceNumber}\nInvoice Date: ${data.invoiceDate}\nSubtotal: ${data.subtotal}\nGST: ${data.gstAmount}\nGrand Total: ${data.grandTotal}\n\nView in Portal: ${data.dashboardUrl}\n\nRegards,\nInfiKnit Apparel`;

  return {
    subject,
    html: wrapEmailLayout(`Tax Invoice ${data.invoiceNumber}`, 'FINAL TAX INVOICE', bodyHtml),
    text
  };
}
