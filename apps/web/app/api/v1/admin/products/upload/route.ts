import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/server';
import { saveProductImage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    let auth = await requirePermission(req, 'products:create');
    if ('errorResponse' in auth && auth.errorResponse.status === 403) {
      auth = await requirePermission(req, 'products:edit');
    }
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const formData = await req.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No image files provided.' },
        { status: 400 }
      );
    }

    if (files.length > 10) {
      return NextResponse.json(
        { success: false, error: 'Maximum 10 images can be uploaded at once.' },
        { status: 400 }
      );
    }

    const uploaded = [];
    for (const file of files) {
      if (!(file instanceof File)) continue;
      const result = await saveProductImage(file, file.name);
      uploaded.push(result);
    }

    if (uploaded.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid image files found in request.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { images: uploaded }
    });
  } catch (error: any) {
    console.error('Error uploading product images:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to upload product images.' },
      { status: 400 }
    );
  }
}
