import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireAuth } from '@/lib/auth/server';
import { isInternalStaff } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  if (!isInternalStaff(auth.session.role)) {
    return NextResponse.json(
      { success: false, error: 'Forbidden. Admin privileges required.' },
      { status: 403 }
    );
  }

  try {
    const businessId = params.id;

    const business = await prisma.business.findUnique({
      where: { id: businessId },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            isActive: true,
            createdAt: true
          }
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: true,
            qualityInspections: {
              orderBy: { createdAt: 'desc' }
            }
          }
        },
        invoices: {
          orderBy: { createdAt: 'desc' },
          include: {
            payments: {
              orderBy: { createdAt: 'desc' }
            }
          }
        }
      }
    });

    if (!business) {
      return NextResponse.json(
        { success: false, error: 'Customer business not found.' },
        { status: 404 }
      );
    }

    const userIds = business.users.map((u) => u.id);
    const userEmails = business.users.map((u) => u.email);

    const [enquiries, proformaInvoices, auditLogs] = await Promise.all([
      prisma.contactInquiry.findMany({
        where: {
          OR: [
            { email: { in: userEmails } }
          ]
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.quotation.findMany({
        where: { businessId: business.id },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.auditLog.findMany({
        where: {
          OR: [
            { recordId: business.id },
            ...(userIds.length > 0 ? [{ userId: { in: userIds } }] : [])
          ]
        },
        orderBy: { createdAt: 'desc' },
        take: 100
      })
    ]);

    // Financial Summary (only VERIFIED payments count toward paid totals)
    const allPayments = business.invoices.flatMap((inv) =>
      inv.payments.map((p) => ({
        ...p,
        invoiceNumber: inv.invoiceNumber
      }))
    );

    const totalInvoicedAmount = business.invoices.reduce(
      (sum, inv) => sum + Number(inv.totalAmount || 0),
      0
    );
    const totalVerifiedPayments = allPayments
      .filter((p) => p.status === 'VERIFIED')
      .reduce((sum, p) => sum + Number(p.verifiedAmount ?? 0), 0);
    const outstandingBalance = Math.max(0, totalInvoicedAmount - totalVerifiedPayments);

    const outstandingInvoices = business.invoices.filter((inv) => {
      const paid = inv.payments
        .filter((p) => p.status === 'VERIFIED')
        .reduce((s, p) => s + Number(p.verifiedAmount ?? 0), 0);
      return Number(inv.totalAmount || 0) - paid > 0.01;
    }).length;

    // Chronological Activity Timeline from real persisted records
    const timeline: Array<{
      eventType: string;
      timestamp: Date;
      reference: string;
      details: string;
    }> = [
      {
        eventType: 'ACCOUNT_REGISTERED',
        timestamp: business.createdAt,
        reference: business.companyName,
        details: `Business registered (${business.verificationStatus})`
      }
    ];

    if (business.verifiedAt) {
      timeline.push({
        eventType: 'ACCOUNT_APPROVED',
        timestamp: business.verifiedAt,
        reference: business.companyName,
        details: `Verification status: ${business.verificationStatus}`
      });
    }

    for (const enq of enquiries) {
      timeline.push({
        eventType: 'ENQUIRY_CREATED',
        timestamp: enq.createdAt,
        reference: enq.id,
        details: `${enq.subject || 'Enquiry'} (${enq.isRead ? 'READ' : 'UNREAD'})`
      });
    }

    for (const pi of proformaInvoices) {
      timeline.push({
        eventType: 'PI_GENERATED',
        timestamp: pi.createdAt,
        reference: pi.quotationNumber,
        details: `Proforma / Quotation ${pi.quotationNumber} — ₹${Number((pi as any).totalAmount ?? (pi as any).finalTotal ?? 0).toLocaleString('en-IN')} (${pi.status})`
      });
    }

    for (const ord of business.orders) {
      timeline.push({
        eventType: 'ORDER_CONFIRMED',
        timestamp: ord.createdAt,
        reference: ord.orderNumber,
        details: `${ord.catalogueType} Order (${ord.totalQuantity} pcs) — ${ord.orderStatus}`
      });
      if (ord.dispatchedAt) {
        timeline.push({
          eventType: 'ORDER_DISPATCHED',
          timestamp: ord.dispatchedAt,
          reference: ord.orderNumber,
          details: `Dispatched via ${(ord as any).courierCompany || (ord as any).courierName || 'Courier'} (${ord.trackingNumber || 'N/A'})`
        });
      }
      if (ord.deliveredAt) {
        timeline.push({
          eventType: 'ORDER_DELIVERED',
          timestamp: ord.deliveredAt,
          reference: ord.orderNumber,
          details: 'Consignment delivered'
        });
      }
    }

    for (const inv of business.invoices) {
      timeline.push({
        eventType: 'FINAL_INVOICE_GENERATED',
        timestamp: inv.createdAt,
        reference: inv.invoiceNumber,
        details: `Tax Invoice ${inv.invoiceNumber} — ₹${Number(inv.totalAmount).toLocaleString('en-IN')}`
      });
    }

    for (const pay of allPayments) {
      timeline.push({
        eventType: pay.status === 'VERIFIED' ? 'PAYMENT_VERIFIED' : 'PAYMENT_SUBMITTED',
        timestamp: pay.verifiedAt || pay.createdAt,
        reference: pay.utrNumber || pay.id,
        details: `₹${Number(pay.verifiedAmount ?? 0).toLocaleString('en-IN')} (${pay.status}) for ${pay.invoiceNumber}`
      });
    }

    for (const log of auditLogs) {
      timeline.push({
        eventType: log.action,
        timestamp: log.createdAt,
        reference: log.recordId || log.module,
        details: log.details || `${log.module} — ${log.action}`
      });
    }

    timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({
      success: true,
      data: {
        business,
        enquiries,
        proformaInvoices,
        orders: business.orders,
        invoices: business.invoices,
        payments: allPayments,
        financialSummary: {
          totalInvoicedAmount,
          totalVerifiedPayments,
          outstandingBalance,
          totalOrders: business.orders.length,
          totalEnquiries: enquiries.length,
          outstandingInvoices
        },
        timeline
      }
    });
  } catch (error) {
    console.error('Customer 360 API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load customer 360 profile.' },
      { status: 500 }
    );
  }
}
