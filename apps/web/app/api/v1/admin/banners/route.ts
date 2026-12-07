import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'banners:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const banners = await prisma.banner.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ success: true, data: { banners } });
  } catch (error) {
    console.error('Banners GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load banners.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'banners:create');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const { title, subtitle, imageUrlDesktop, imageUrlMobile, ctaText, ctaUrl, sortOrder, isActive } = body;
    if (!title?.trim() || !imageUrlDesktop?.trim()) {
      return NextResponse.json({ success: false, error: 'Title and desktop image URL are required.' }, { status: 400 });
    }

    const banner = await prisma.banner.create({
      data: {
        title: title.trim(),
        imageUrl: imageUrlDesktop.trim(),
        storagePath: imageUrlDesktop.trim(),
        altText: title.trim(),
        buttonLabel: ctaText?.trim() || null,
        buttonLink: ctaUrl?.trim() || null,
        displayOrder: parseInt(sortOrder || '0', 10) || 0,
        isEnabled: isActive !== undefined ? Boolean(isActive) : true
      }
    });

    return NextResponse.json({ success: true, data: banner }, { status: 201 });
  } catch (error) {
    console.error('Banners POST error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create banner.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'banners:edit');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const { id, isActive, title, sortOrder, imageUrlDesktop, ctaUrl } = body;
    if (!id) return NextResponse.json({ success: false, error: 'Banner ID is required.' }, { status: 400 });

    const updated = await prisma.banner.update({
      where: { id },
      data: {
        ...(isActive !== undefined ? { isEnabled: Boolean(isActive) } : {}),
        ...(title !== undefined ? { title: title.trim(), altText: title.trim() } : {}),
        ...(sortOrder !== undefined ? { displayOrder: parseInt(sortOrder, 10) || 0 } : {}),
        ...(imageUrlDesktop !== undefined ? { imageUrl: imageUrlDesktop.trim(), storagePath: imageUrlDesktop.trim() } : {}),
        ...(ctaUrl !== undefined ? { buttonLink: ctaUrl?.trim() || null } : {})
      }
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Banners PATCH error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update banner.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'banners:delete');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Banner ID is required.' }, { status: 400 });

    await prisma.banner.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Banners DELETE error:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete banner.' }, { status: 500 });
  }
}
