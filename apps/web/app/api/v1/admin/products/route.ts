import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { productSchema } from '@infiknit/shared';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'products:view');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { searchParams } = new URL(req.url);
    const catalogueType = searchParams.get('catalogueType');
    const isPublished = searchParams.get('isPublished');
    const search = searchParams.get('search')?.trim();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (catalogueType && catalogueType !== 'ALL') {
      where.catalogueType = catalogueType;
    }

    if (isPublished && isPublished !== 'ALL') {
      where.isPublished = isPublished === 'true';
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { slug: { contains: search } },
        { fabricComposition: { contains: search } },
        { variants: { some: { sku: { contains: search } } } }
      ];
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          variants: true,
          images: { orderBy: { sortOrder: 'asc' } },
          priceTiers: { orderBy: { minQuantity: 'asc' } },
          _count: {
            select: { orderItems: true }
          }
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      data: {
        products,
        pagination: {
          total,
          page,
          pageSize: limit,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin products:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve products list.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'products:create');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const body = await req.json();
    const parsed = productSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid product input',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Check slug uniqueness
    const existingSlug = await prisma.product.findUnique({
      where: { slug: data.slug }
    });

    if (existingSlug) {
      return NextResponse.json(
        { success: false, error: `Product slug "${data.slug}" already exists. Please choose a unique slug.` },
        { status: 409 }
      );
    }

    // Atomic creation
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          catalogueType: data.catalogueType,
          title: data.title,
          slug: data.slug,
          description: data.description,
          fabricComposition: data.fabricComposition,
          gsm: data.gsm,
          basePrice: data.basePrice,
          isPublished: data.isPublished,
          variants: {
            create: data.variants.map((v) => ({
              sku: v.sku,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              priceAdjustment: v.priceAdjustment,
              isActive: v.isActive
            }))
          },
          priceTiers: {
            create: data.tiers.map((t) => {
              const orderType = t.orderType;
              const minQ = t.minQuantity;
              const maxQ = t.maxQuantity ?? null;
              if (orderType === 'SAMPLE' && (minQ !== 50 || maxQ !== 50)) {
                throw new Error('INVALID_TIER_RANGE');
              }
              if (orderType === 'BULK' && minQ < 500) {
                throw new Error('INVALID_TIER_RANGE');
              }
              return {
                orderType,
                size: t.size,
                minQuantity: minQ,
                maxQuantity: maxQ,
                unitPrice: t.unitPrice
              };
            })
          },
          images: {
            create: data.images.map((img, idx) => ({
              url: img.url,
              altText: img.altText || data.title,
              sortOrder: img.sortOrder ?? idx,
              isPrimary: img.isPrimary ?? idx === 0
            }))
          }
        },
        include: {
          variants: true,
          priceTiers: true,
          images: { orderBy: { sortOrder: 'asc' } }
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'create',
          module: 'products',
          recordId: created.id,
          details: JSON.stringify({
            title: created.title,
            catalogueType: created.catalogueType,
            basePrice: data.basePrice,
            variantCount: data.variants.length,
            tierCount: data.tiers.length
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Product successfully created.',
        data: product
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_TIER_RANGE') {
      return NextResponse.json(
        { success: false, error: 'Invalid pricing tier configuration. SAMPLE requires exactly 50 pcs; BULK requires at least 500 pcs.' },
        { status: 400 }
      );
    }
    console.error('Error creating product:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create product.' },
      { status: 500 }
    );
  }
}
