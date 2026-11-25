import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { designSubmissionSchema, isInternalStaff } from '@infiknit/shared';
import { requireAuth, requireBusinessApproved } from '@/lib/auth/server';
import { saveTechPackFile, StoredFileResult } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    const isStaff = isInternalStaff(session.role);

    const where: any = {};
    if (!isStaff) {
      if (!session.businessId) {
        return NextResponse.json({ success: true, data: [] });
      }
      where.businessId = session.businessId;
    }

    const submissions = await prisma.designSubmission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        business: {
          select: {
            id: true,
            companyName: true,
            city: true,
            state: true
          }
        },
        artworkFiles: true,
        proofs: {
          include: {
            revisions: { orderBy: { version: 'desc' }, take: 1 }
          }
        },
        _count: {
          select: { quotations: true }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: submissions
    });
  } catch (error) {
    console.error('Error fetching design submissions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve custom design submissions.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireBusinessApproved(req);
    if ('errorResponse' in auth) {
      return auth.errorResponse;
    }

    const { session } = auth;
    if (!session.businessId) {
      return NextResponse.json(
        { success: false, error: 'User must belong to a registered business to submit designs.' },
        { status: 400 }
      );
    }

    const contentType = req.headers.get('content-type') || '';
    let bodyData: any = {};
    const uploadedFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const payloadString = formData.get('data') as string;
      if (payloadString) {
        bodyData = JSON.parse(payloadString);
      } else {
        // Form field fallback
        bodyData = {
          garmentType: formData.get('garmentType'),
          fabricPreferences: formData.get('fabricPreferences'),
          colorSpecifications: formData.get('colorSpecifications'),
          sizeBreakdown: JSON.parse((formData.get('sizeBreakdown') as string) || '[]'),
          totalQuantity: parseInt((formData.get('totalQuantity') as string) || '0', 10),
          instructions: formData.get('instructions') || undefined,
          orderType: formData.get('orderType')
        };
      }

      const files = formData.getAll('files');
      for (const item of files) {
        if (item instanceof File && item.size > 0) {
          uploadedFiles.push(item);
        }
      }
    } else {
      bodyData = await req.json();
    }

    const parsed = designSubmissionSchema.safeParse(bodyData);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed for design submission',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Save uploaded files to storage
    const savedFiles: StoredFileResult[] = [];
    for (const f of uploadedFiles) {
      const saved = await saveTechPackFile(f, f.name);
      savedFiles.push(saved);
    }

    // Persist in DB atomically
    const submission = await prisma.$transaction(async (tx) => {
      const created = await tx.designSubmission.create({
        data: {
          businessId: session.businessId!,
          userId: session.userId,
          garmentType: data.garmentType,
          fabricPreferences: data.fabricPreferences,
          colorSpecifications: data.colorSpecifications,
          sizeBreakdown: JSON.stringify(data.sizeBreakdown),
          totalQuantity: data.totalQuantity,
          instructions: data.instructions,
          orderType: data.orderType,
          status: 'SUBMITTED',
          artworkFiles: {
            create: savedFiles.map((sf) => ({
              fileName: sf.fileName,
              storagePath: sf.storagePath,
              mimeType: sf.mimeType,
              fileSize: sf.fileSize,
              magicBytes: sf.magicBytes
            }))
          }
        },
        include: {
          artworkFiles: true
        }
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'submit',
          module: 'designs',
          recordId: created.id,
          details: JSON.stringify({
            garmentType: created.garmentType,
            orderType: created.orderType,
            totalQuantity: created.totalQuantity,
            filesCount: savedFiles.length
          }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Client Portal'
        }
      });

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Custom manufacturing design inquiry submitted successfully.',
        data: submission
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error submitting custom design:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to submit design inquiry.' },
      { status: 500 }
    );
  }
}
