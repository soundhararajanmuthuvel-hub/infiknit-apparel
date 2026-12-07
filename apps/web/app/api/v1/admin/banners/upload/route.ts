import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/server';
import { saveProductImage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'banners:create');
    if ('errorResponse' in auth) return auth.errorResponse;

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'No image file provided.' }, { status: 400 });
    }

    const result = await saveProductImage(file, file.name);
    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Banner image upload error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to upload banner image.' },
      { status: 400 }
    );
  }
}
