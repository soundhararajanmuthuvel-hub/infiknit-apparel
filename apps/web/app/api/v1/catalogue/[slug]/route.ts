import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const slug = params.slug;

    const product = await prisma.product.findUnique({
      where: { slug },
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
      }
    });

    if (!product || !product.isPublished) {
      return NextResponse.json(
        { success: false, error: 'Product not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error('Product details error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch product details.' },
      { status: 500 }
    );
  }
}
