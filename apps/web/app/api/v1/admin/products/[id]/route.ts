import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'products:view');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        variants: {
          include: {
            inventoryStocks: true
          }
        },
        images: { orderBy: { sortOrder: 'asc' } },
        priceTiers: { orderBy: { minQuantity: 'asc' } }
      }
    });

    if (!product) {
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
    console.error('Error fetching product detail:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve product.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'products:edit');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const body = await req.json();

    const existing = await prisma.product.findUnique({
      where: { id: params.id }
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Product not found.' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: any = {};
    if (body.title !== undefined) updateData.title = body.title.trim();
    if (body.description !== undefined) updateData.description = body.description.trim();
    if (body.fabricComposition !== undefined) updateData.fabricComposition = body.fabricComposition.trim();
    if (body.gsm !== undefined) updateData.gsm = parseInt(body.gsm, 10);
    if (body.basePrice !== undefined) updateData.basePrice = parseFloat(body.basePrice);
    if (body.isPublished !== undefined) updateData.isPublished = Boolean(body.isPublished);

    const [updated] = await prisma.$transaction(async (tx) => {
      if (Array.isArray(body.images)) {
        await tx.productImage.deleteMany({ where: { productId: params.id } });
        if (body.images.length > 0) {
          await tx.productImage.createMany({
            data: body.images.map((img: any, idx: number) => ({
              productId: params.id,
              url: String(img.url),
              altText: img.altText ? String(img.altText) : (updateData.title || existing.title),
              sortOrder: typeof img.sortOrder === 'number' ? img.sortOrder : idx,
              isPrimary: Boolean(img.isPrimary ?? idx === 0)
            }))
          });
        }
      }

      if (Array.isArray(body.variants)) {
        await tx.productVariant.deleteMany({ where: { productId: params.id } });
        if (body.variants.length > 0) {
          await tx.productVariant.createMany({
            data: body.variants.map((v: any) => ({
              productId: params.id,
              sku: String(v.sku).trim(),
              size: String(v.size).trim(),
              colorName: String(v.colorName).trim(),
              colorHex: String(v.colorHex),
              priceAdjustment: Number(v.priceAdjustment || 0),
              isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
            }))
          });
        }
      }

      if (Array.isArray(body.tiers)) {
        for (const t of body.tiers) {
          const orderType = t.orderType === 'SAMPLE' ? 'SAMPLE' : 'BULK';
          const size = String(t.size || 'S-XL').trim();
          const minQ = Number(t.minQuantity);
          const maxQ = t.maxQuantity === null || t.maxQuantity === undefined || t.maxQuantity === '' ? null : Number(t.maxQuantity);
          const price = Number(t.unitPrice);
          if (!size || !Number.isInteger(minQ) || minQ <= 0 || !Number.isFinite(price) || price <= 0 || (maxQ !== null && (!Number.isInteger(maxQ) || maxQ < minQ))) {
            throw new Error('INVALID_TIER_RANGE');
          }
          if (orderType === 'SAMPLE' && (minQ !== 50 || maxQ !== 50)) {
            throw new Error('INVALID_TIER_RANGE');
          }
          if (orderType === 'BULK' && minQ < 500) {
            throw new Error('INVALID_TIER_RANGE');
          }
        }
        await tx.quantityPriceTier.deleteMany({ where: { productId: params.id } });
        if (body.tiers.length > 0) {
          await tx.quantityPriceTier.createMany({
            data: body.tiers.map((t: any) => ({
              productId: params.id,
              orderType: t.orderType === 'SAMPLE' ? 'SAMPLE' : 'BULK',
              size: String(t.size || 'S-XL').trim(),
              minQuantity: Number(t.minQuantity),
              maxQuantity: t.maxQuantity === null || t.maxQuantity === undefined || t.maxQuantity === '' ? null : Number(t.maxQuantity),
              unitPrice: Number(t.unitPrice)
            }))
          });
        }
      }

      const prod = await tx.product.update({
        where: { id: params.id },
        data: updateData,
        include: {
          variants: true,
          priceTiers: true,
          images: { orderBy: { sortOrder: 'asc' } }
        }
      });

      const log = await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'edit',
          module: 'products',
          recordId: params.id,
          details: JSON.stringify({
            title: existing.title,
            updatedFields: Object.keys(updateData)
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return [prod, log];
    });

    return NextResponse.json({
      success: true,
      message: 'Product updated successfully.',
      data: updated
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_TIER_RANGE') {
      return NextResponse.json(
        { success: false, error: 'Invalid pricing tier configuration. SAMPLE requires exactly 50 pcs; BULK requires at least 500 pcs.' },
        { status: 400 }
      );
    }
    console.error('Error updating product:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update product.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'products:delete');
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;

    const existing = await prisma.product.findUnique({
      where: { id: params.id }
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Product not found.' },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.product.delete({
        where: { id: params.id }
      }),
      prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: 'delete',
          module: 'products',
          recordId: params.id,
          details: JSON.stringify({
            title: existing.title,
            catalogueType: existing.catalogueType
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: `Product "${existing.title}" deleted successfully.`
    });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete product.' },
      { status: 500 }
    );
  }
}
