import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { parseShopFilters } from '@infiknit/shared';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawParams: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      rawParams[key] = val;
    });

    const filters = parseShopFilters(rawParams);

    const typeParam = (searchParams.get('type') || searchParams.get('catalogueType'))?.toUpperCase();
    if (typeParam && typeParam !== 'ALL' && typeParam !== 'SAMPLE' && typeParam !== 'BULK') {
      return NextResponse.json(
        { success: false, error: 'Invalid catalogue type. Must be SAMPLE, BULK, or ALL.' },
        { status: 400 }
      );
    }

    const whereClause: any = {
      isPublished: true
    };

    if (filters.catalogueType && filters.catalogueType !== 'ALL') {
      whereClause.catalogueType = filters.catalogueType;
    }

    if (filters.category) {
      whereClause.category = {
        slug: filters.category
      };
    }

    if (filters.material) {
      whereClause.OR = [
        { fabricComposition: { contains: filters.material } },
        { material: { name: { contains: filters.material } } }
      ];
    }

    if (filters.size) {
      whereClause.variants = {
        some: {
          size: { equals: filters.size },
          isActive: true
        }
      };
    }

    if (filters.color) {
      const existing = whereClause.variants?.some || {};
      whereClause.variants = {
        some: {
          ...existing,
          colorName: { contains: filters.color },
          isActive: true
        }
      };
    }

    if (filters.q) {
      const searchTerms = [
        { title: { contains: filters.q } },
        { description: { contains: filters.q } }
      ];
      if (whereClause.OR) {
        whereClause.AND = [{ OR: whereClause.OR }, { OR: searchTerms }];
        delete whereClause.OR;
      } else {
        whereClause.OR = searchTerms;
      }
    }

    let orderBy: any = { createdAt: 'desc' };
    if (filters.sort === 'price_asc') {
      orderBy = { basePrice: 'asc' };
    } else if (filters.sort === 'price_desc') {
      orderBy = { basePrice: 'desc' };
    } else if (filters.sort === 'title_asc') {
      orderBy = { title: 'asc' };
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where: whereClause }),
      prisma.product.findMany({
        where: whereClause,
        include: {
          category: true,
          material: true,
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
        orderBy,
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit
      })
    ]);

    return NextResponse.json({
      success: true,
      data: products,
      pagination: {
        total,
        page: filters.page,
        limit: filters.limit,
        totalPages: Math.ceil(total / filters.limit) || 1
      }
    });
  } catch (error) {
    console.error('Catalogue fetch error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch catalogue items.' },
      { status: 500 }
    );
  }
}
