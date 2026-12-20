import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@infiknit/database';
import { isEmailConfigured, sendInvoiceEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const businessName = String(body?.businessName || '').trim();
    const contactPerson = String(body?.contactPerson || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const phone = String(body?.phone || '').trim();
    const addressLine1 = String(body?.addressLine1 || '').trim();
    const city = String(body?.city || '').trim();
    const state = String(body?.state || '').trim();
    const postalCode = String(body?.postalCode || '').trim();
    const gstin = body?.gstin ? String(body.gstin).trim().toUpperCase() : null;
    const businessType = String(body?.businessType || 'RESELLER').trim();
    const password = String(body?.password || '');

    if (!businessName || !contactPerson || !email || !phone || !addressLine1 || !city || !state || !postalCode || password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'All required fields must be filled and password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ success: false, error: 'Invalid email address.' }, { status: 400 });
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { phone }] }
    });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'An account with this email or mobile number already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const role = await prisma.role.findFirst({
      where: { name: { in: ['RESELLER', 'CUSTOMER_ADMIN'] } }
    });

    const created = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          companyName: businessName,
          businessType,
          addressLine1,
          city,
          state,
          postalCode,
          gstin,
          verificationStatus: 'PENDING_APPROVAL'
        }
      });

      const user = await tx.user.create({
        data: {
          email,
          phone,
          fullName: contactPerson,
          passwordHash,
          businessId: business.id,
          isActive: true,
          isEmailVerified: false,
          userRoles: role ? { create: { roleId: role.id } } : undefined
        }
      });

      return { business, user };
    });

    if (isEmailConfigured()) {
      await sendInvoiceEmail({
        to: email,
        subject: 'Reseller Application Received — InfiKnit Apparels',
        text: `Dear ${contactPerson},\n\nThank you for applying for an InfiKnit Apparels Reseller account for ${businessName}. Your application is pending admin approval.\n\nRegards,\nInfiKnit Apparels`
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Reseller registration submitted. Your account is pending admin approval.',
        data: { businessId: created.business.id, status: created.business.verificationStatus }
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Reseller registration error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Registration failed.' }, { status: 500 });
  }
}
