import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'businesses:view');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search')?.trim();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status && status !== 'ALL') {
      where.verificationStatus = status;
    }

    if (search) {
      where.OR = [
        { companyName: { contains: search } },
        { gstin: { contains: search } },
        { city: { contains: search } },
        { state: { contains: search } },
        { users: { some: { email: { contains: search } } } },
        { users: { some: { fullName: { contains: search } } } }
      ];
    }

    const [total, businesses] = await Promise.all([
      prisma.business.count({ where }),
      prisma.business.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          users: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
              createdAt: true
            }
          },
          _count: {
            select: {
              orders: true,
              quotations: true
            }
          }
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        businesses,
        pagination: {
          total,
          page,
          pageSize: limit,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin businesses:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve businesses list.' },
      { status: 500 }
    );
  }
}
