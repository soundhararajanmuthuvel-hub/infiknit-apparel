import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requireBusinessApproved } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireBusinessApproved(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const businessId = auth.session.businessId!;

  const [products, overrides] = await Promise.all([
    prisma.product.findMany({
      where: { isPublished: true },
      include: {
        category: { select: { name: true, slug: true } },
        priceTiers: { orderBy: { minQuantity: 'asc' } }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.resellerPrice.findMany({
      where: { businessId, isActive: true }
    })
  ]);

  const overrideMap = new Map(overrides.map((o) => [o.productId, Number(o.unitPrice)]));

  const data = products.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    catalogueType: p.catalogueType,
    category: p.category?.name || null,
    fabricComposition: p.fabricComposition,
    gsm: p.gsm,
    basePrice: Number(p.basePrice),
    resellerPrice: overrideMap.get(p.id) ?? null,
    minOrderQty: p.catalogueType === 'SAMPLE' ? 50 : 500,
    priceTiers: p.priceTiers.map((t) => ({
      minQuantity: t.minQuantity,
      maxQuantity: t.maxQuantity,
      unitPrice: Number(t.unitPrice)
    }))
  }));

  return NextResponse.json({ success: true, data });
}
