import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const typeParam = (searchParams.get('type') || searchParams.get('catalogueType'))?.toUpperCase();

    if (typeParam && typeParam !== 'SAMPLE' && typeParam !== 'BULK') {
      return NextResponse.json(
        { success: false, error: 'Invalid catalogue type. Must be SAMPLE or BULK.' },
        { status: 400 }
      );
    }

    const whereClause: { isPublished: boolean; catalogueType?: string } = {
      isPublished: true
    };

    if (typeParam) {
      whereClause.catalogueType = typeParam;
    }

    const products = await prisma.product.findMany({
      where: whereClause,
      include: {
        variants: {
          where: { isActive: true }
        },
        priceTiers: {
          orderBy: { minQuantity: 'asc' }
        },
        images: {
          orderBy: { sortOrder: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Catalogue fetch error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch catalogue items.' },
      { status: 500 }
    );
  }
}
