import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { escapeCsvField } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'marketing:leads:view' as any);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { session } = auth;
  const sp = req.nextUrl.searchParams;
  const search = sp.get('search')?.trim() || '';
  const source = sp.get('source') || '';
  const statusId = sp.get('statusId') || '';
  const assignedAdminId = sp.get('assignedAdminId') || '';

  const where: any = { isDeleted: false };
  if (source && source !== 'ALL') where.leadSource = source;
  if (statusId && statusId !== 'ALL') where.statusId = statusId;
  if (assignedAdminId && assignedAdminId !== 'ALL') where.assignedAdminId = assignedAdminId;
  if (search) {
    where.OR = [
      { fullName: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } },
      { businessName: { contains: search } },
      { referenceNumber: { contains: search } }
    ];
  }

  const leads = await prisma.enquiry.findMany({
    where,
    include: {
      status: { select: { name: true } },
      assignedAdmin: { select: { fullName: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 5000
  });

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      action: 'EXPORT_MARKETING_LEADS',
      module: 'marketing',
      recordId: session.userId,
      details: JSON.stringify({ count: leads.length, search, source })
    }
  });

  const header = ['Ref', 'Name', 'Email', 'Phone', 'Company', 'Source', 'Campaign', 'Status', 'Assigned To', 'Created At'];
  const lines = [
    header.map(escapeCsvField).join(','),
    ...leads.map((l) =>
      [
        l.referenceNumber,
        l.fullName,
        l.email,
        l.phone,
        l.businessName || '',
        l.leadSource || 'Website',
        l.campaignName || '',
        l.status?.name || 'New',
        l.assignedAdmin?.fullName || '',
        l.createdAt.toISOString()
      ]
        .map(escapeCsvField)
        .join(',')
    )
  ];

  return new NextResponse(lines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="infiknit-leads-${new Date().toISOString().slice(0, 10)}.csv"`
    }
  });
}
