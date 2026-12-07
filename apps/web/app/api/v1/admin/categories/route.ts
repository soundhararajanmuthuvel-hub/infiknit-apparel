import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'products:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } }
      ];
    }

    const categories = await prisma.productCategory.findMany({
      where,
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({ success: true, data: { categories } });
  } catch (error) {
    console.error('Categories GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load categories.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'products:create');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const { name, slug, description, imageUrl } = body;
    if (!name?.trim() || !slug?.trim()) {
      return NextResponse.json({ success: false, error: 'Category name and slug are required.' }, { status: 400 });
    }

    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const existing = await prisma.productCategory.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json({ success: false, error: 'Category slug already exists.' }, { status: 409 });
    }

    const category = await prisma.productCategory.create({
      data: {
        name: name.trim(),
        slug: cleanSlug,
        description: description?.trim() || null
      }
    });

    return NextResponse.json({ success: true, data: category }, { status: 201 });
  } catch (error) {
    console.error('Categories POST error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create category.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'products:edit');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const { id, name, description, imageUrl } = body;
    if (!id) return NextResponse.json({ success: false, error: 'Category ID is required.' }, { status: 400 });

    const updated = await prisma.productCategory.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description: description?.trim() || null } : {})
      }
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Categories PATCH error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update category.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'products:delete');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Category ID is required.' }, { status: 400 });

    const count = await prisma.product.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        { success: false, error: `Cannot delete category with ${count} linked products.` },
        { status: 409 }
      );
    }

    await prisma.productCategory.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Categories DELETE error:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete category.' }, { status: 500 });
  }
}
