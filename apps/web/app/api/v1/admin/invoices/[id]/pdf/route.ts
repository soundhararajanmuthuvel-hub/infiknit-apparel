import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { generateProformaPdf } from '@/lib/proforma-pdf';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requirePermission(req, 'invoices:create');
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: params.id },
    include: {
      business: {
        include: {
          users: { select: { email: true, fullName: true }, take: 1 }
        }
      },
      order: {
        include: {
          items: true
        }
      }
    }
  });

  if (!invoice) {
    return NextResponse.json({ success: false, error: 'Invoice not found.' }, { status: 404 });
  }

  const primaryUser = invoice.business?.users?.[0];
  const customerName = primaryUser?.fullName || invoice.business?.companyName || 'Customer';
  const recipientEmail = primaryUser?.email || '';
  const grandTotal = Number(invoice.totalAmount);
  const items = (invoice.order?.items || []).map((item) => ({
    description: item.productTitleSnapshot,
    hsn: null,
    quantity: item.quantity,
    rate: Number(item.unitPriceSnapshot),
    amount: Number(item.totalPriceSnapshot)
  }));

  const typeParam = req.nextUrl.searchParams.get('type');
  const isProforma = typeParam === 'proforma';
  const disposition = req.nextUrl.searchParams.get('disposition') === 'inline' ? 'inline' : 'attachment';

  const pdfBuffer = await generateProformaPdf({
    documentType: isProforma ? 'PROFORMA' : 'INVOICE',
    invoiceNumber: invoice.invoiceNumber,
    issuedAt: invoice.issuedAt,
    poNumber: invoice.order?.orderNumber || null,
    customerName,
    companyName: invoice.business?.companyName || customerName,
    customerEmail: recipientEmail,
    customerPhone: null,
    customerGstin: invoice.business?.gstin || null,
    customerAddress: invoice.business?.addressLine1 || null,
    items: items.length > 0 ? items : [{ description: 'Apparel Order', quantity: 1, rate: grandTotal, amount: grandTotal }],
    subtotal: grandTotal,
    taxAmount: 0,
    grandTotal,
    advancePercentage: invoice.snapshotAdvancePercentage,
    balancePercentage: invoice.snapshotBalancePercentage,
    upiPayeeName: invoice.snapshotPayeeName,
    upiId: invoice.snapshotUpiId,
    paymentInstructions: invoice.snapshotInstructions
  });

  const filename = isProforma ? `PI-${invoice.invoiceNumber}.pdf` : `${invoice.invoiceNumber}.pdf`;
  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${filename}"`
    }
  });
}
