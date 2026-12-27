import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';
import { deleteProductImageFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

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

    // Prepare update data with validation
    const updateData: any = {};
    if (body.title !== undefined) updateData.title = String(body.title).trim();
    if (body.description !== undefined) updateData.description = String(body.description).trim();
    if (body.fabricComposition !== undefined) updateData.fabricComposition = String(body.fabricComposition).trim();
    if (body.gsm !== undefined) {
      const gsmNum = Number(body.gsm);
      if (!Number.isInteger(gsmNum) || gsmNum <= 0) {
        return NextResponse.json(
          { success: false, error: 'GSM must be a positive integer.' },
          { status: 400 }
        );
      }
      updateData.gsm = gsmNum;
    }
    if (body.basePrice !== undefined) {
      const basePriceNum = Number(body.basePrice);
      if (!Number.isFinite(basePriceNum) || basePriceNum <= 0) {
        return NextResponse.json(
          { success: false, error: 'Base price must be a positive number.' },
          { status: 400 }
        );
      }
      updateData.basePrice = basePriceNum;
    }
    if (body.isPublished !== undefined) updateData.isPublished = Boolean(body.isPublished);

    let removedImageUrls: string[] = [];

    const [updated] = await prisma.$transaction(async (tx) => {
      if (Array.isArray(body.images)) {
        const previousImages = await tx.productImage.findMany({
          where: { productId: params.id },
          select: { url: true }
        });
        const normalizedImages = body.images.map((img: any, idx: number) => {
          const url = String(img?.url ?? '').trim();
          if (!isSafeImageUrl(url)) {
            throw new Error('INVALID_IMAGE_URL');
          }
          return {
            productId: params.id,
            url,
            altText: img?.altText ? String(img.altText).trim() : (updateData.title || existing.title),
            sortOrder: typeof img?.sortOrder === 'number' && Number.isInteger(img.sortOrder) && img.sortOrder >= 0 ? img.sortOrder : idx,
            isPrimary: Boolean(img?.isPrimary)
          };
        });

        // Guarantee exactly one primary image when any images exist
        if (normalizedImages.length > 0) {
          let primaryIdx = normalizedImages.findIndex((img: { isPrimary: boolean }) => img.isPrimary);
          if (primaryIdx === -1) primaryIdx = 0;
          normalizedImages.forEach((img: { isPrimary: boolean; sortOrder: number }, idx: number) => {
            img.isPrimary = idx === primaryIdx;
            img.sortOrder = idx;
          });
        }

        const nextUrlSet = new Set(normalizedImages.map((img: { url: string }) => img.url));
        removedImageUrls = previousImages
          .map((p) => p.url)
          .filter((url) => !nextUrlSet.has(url));

        await tx.productImage.deleteMany({ where: { productId: params.id } });
        if (normalizedImages.length > 0) {
          await tx.productImage.createMany({ data: normalizedImages });
        }
      }

      if (Array.isArray(body.variants)) {
        const existingVariants = await tx.productVariant.findMany({
          where: { productId: params.id },
          include: { _count: { select: { inventoryStocks: true } } }
        });
        const existingBySku = new Map(existingVariants.map((ev) => [ev.sku, ev]));
        const incomingSkus = new Set<string>();

        for (const v of body.variants) {
          const sku = String(v.sku).trim();
          if (!sku) continue;
          incomingSkus.add(sku);
          const match = existingBySku.get(sku);
          if (match) {
            await tx.productVariant.update({
              where: { id: match.id },
              data: {
                size: String(v.size).trim(),
                colorName: String(v.colorName).trim(),
                colorHex: String(v.colorHex),
                priceAdjustment: Number(v.priceAdjustment || 0),
                isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
              }
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: params.id,
                sku,
                size: String(v.size).trim(),
                colorName: String(v.colorName).trim(),
                colorHex: String(v.colorHex),
                priceAdjustment: Number(v.priceAdjustment || 0),
                isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
              }
            });
          }
        }

        for (const ev of existingVariants) {
          if (!incomingSkus.has(ev.sku)) {
            if (ev._count.inventoryStocks > 0) {
              // Preserve variant and its inventory history by soft-deactivating
              await tx.productVariant.update({
                where: { id: ev.id },
                data: { isActive: false }
              });
            } else {
              await tx.productVariant.delete({ where: { id: ev.id } });
            }
          }
        }
      }

      if (Array.isArray(body.tiers)) {
        const normalizedTiers = body.tiers.map((t: any) => {
          if (t.orderType !== undefined && t.orderType !== 'SAMPLE' && t.orderType !== 'BULK') {
            throw new Error('INVALID_TIER_RANGE');
          }
          const orderType: 'SAMPLE' | 'BULK' = t.orderType === 'SAMPLE' ? 'SAMPLE' : 'BULK';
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
          return {
            productId: params.id,
            orderType,
            size,
            minQuantity: minQ,
            maxQuantity: maxQ,
            unitPrice: price
          };
        });
        await tx.quantityPriceTier.deleteMany({ where: { productId: params.id } });
        if (normalizedTiers.length > 0) {
          await tx.quantityPriceTier.createMany({
            data: normalizedTiers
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

    if (removedImageUrls.length > 0) {
      await cleanupUnreferencedImages(removedImageUrls);
    }

    return NextResponse.json({
      success: true,
      message: 'Product updated successfully.',
      data: updated
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_IMAGE_URL') {
      return NextResponse.json(
        { success: false, error: 'Invalid image URL provided.' },
        { status: 400 }
      );
    }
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

async function cleanupUnreferencedImages(urls: string[]): Promise<void> {
  for (const url of urls) {
    if (!url.startsWith('/api/v1/products/images/')) continue;
    try {
      const [prodRefCount, bannerRefCount] = await Promise.all([
        prisma.productImage.count({ where: { url } }),
        prisma.banner.count({ where: { imageUrl: url } })
      ]);
      if (prodRefCount === 0 && bannerRefCount === 0) {
        deleteProductImageFile(url);
      }
    } catch (err) {
      console.error('Failed to clean up unreferenced product image:', err);
    }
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
      where: { id: params.id },
      include: { images: { select: { url: true } } }
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Product not found.' },
        { status: 404 }
      );
    }

    const imageUrlsToCheck = existing.images.map((img) => img.url);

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

    if (imageUrlsToCheck.length > 0) {
      await cleanupUnreferencedImages(imageUrlsToCheck);
    }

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
