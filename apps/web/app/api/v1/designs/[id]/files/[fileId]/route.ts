import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { prisma } from '@infiknit/database';
import { requireAuth, checkBusinessScope } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string; fileId: string } }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;

    const submission = await prisma.designSubmission.findUnique({
      where: { id: params.id },
      select: { businessId: true }
    });

    if (!submission) {
      return NextResponse.json(
        { success: false, error: 'File not found.' },
        { status: 404 }
      );
    }

    // Anti-IDOR: must belong to the business
    const scope = checkBusinessScope(session, submission.businessId);
    if (!scope.allowed) {
      return scope.errorResponse!;
    }

    const fileRecord = await prisma.designArtworkFile.findUnique({
      where: { id: params.fileId }
    });

    if (!fileRecord || fileRecord.submissionId !== params.id) {
      return NextResponse.json(
        { success: false, error: 'File record not found.' },
        { status: 404 }
      );
    }

    if (!fs.existsSync(fileRecord.storagePath)) {
      return NextResponse.json(
        { success: false, error: 'Underlying file missing from storage.' },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(fileRecord.storagePath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': fileRecord.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(fileRecord.fileName)}"`,
        'Content-Length': fileRecord.fileSize.toString()
      }
    });
  } catch (error) {
    console.error('Error serving techpack file:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to download file.' },
      { status: 500 }
    );
  }
}
