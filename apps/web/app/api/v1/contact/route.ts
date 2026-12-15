import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  phone: z.string().max(30).trim().optional().or(z.literal('')),
  subject: z.string().max(150).trim().optional().or(z.literal('')),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000).trim()
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          errors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const [inquiry, enquiry] = await prisma.$transaction(async (tx) => {
      const createdInquiry = await tx.contactInquiry.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          phone: parsed.data.phone || null,
          subject: parsed.data.subject || null,
          message: parsed.data.message
        }
      });

      let newStatus = await tx.leadStatus.findFirst({
        where: { name: { contains: 'New' } }
      });
      if (!newStatus) {
        newStatus = await tx.leadStatus.findFirst();
      }
      if (!newStatus) {
        newStatus = await tx.leadStatus.create({
          data: { name: 'New', slug: 'new' }
        });
      }

      const refNumber = `ENQ-${Date.now().toString().slice(-6)}`;
      const fullMessage = parsed.data.subject
        ? `Subject: ${parsed.data.subject}\n\n${parsed.data.message}`
        : parsed.data.message;

      const createdEnquiry = await tx.enquiry.create({
        data: {
          referenceNumber: refNumber,
          customerType: 'B2B',
          fullName: parsed.data.name,
          email: parsed.data.email,
          phone: parsed.data.phone || 'Not provided',
          businessName: parsed.data.subject || null,
          message: fullMessage,
          statusId: newStatus.id,
          sourcePage: typeof body?.sourcePage === 'string' && body.sourcePage.trim() ? body.sourcePage.trim().slice(0, 200) : (req.headers.get('referer')?.slice(0, 200) || '/contact'),
          leadSource: typeof body?.utm_source === 'string' && body.utm_source.trim() ? body.utm_source.trim().slice(0, 100) : 'Website',
          utmSource: typeof body?.utm_source === 'string' ? body.utm_source.trim().slice(0, 100) || null : null,
          utmMedium: typeof body?.utm_medium === 'string' ? body.utm_medium.trim().slice(0, 100) || null : null,
          utmCampaign: typeof body?.utm_campaign === 'string' ? body.utm_campaign.trim().slice(0, 100) || null : null,
          utmContent: typeof body?.utm_content === 'string' ? body.utm_content.trim().slice(0, 100) || null : null,
          utmTerm: typeof body?.utm_term === 'string' ? body.utm_term.trim().slice(0, 100) || null : null,
          consentGiven: true
        }
      });

      return [createdInquiry, createdEnquiry];
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Your inquiry has been received. Our team will contact your business by email.',
        data: { id: inquiry.id, enquiryNumber: enquiry.referenceNumber }
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Contact inquiry error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process inquiry. Please try again later.' },
      { status: 500 }
    );
  }
}
