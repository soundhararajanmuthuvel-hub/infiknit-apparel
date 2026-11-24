import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@infiknit/database';
import { businessRegistrationSchema } from '@infiknit/shared';
import bcrypt from 'bcrypt';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = businessRegistrationSchema.safeParse(body);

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

    const {
      companyName,
      gstin,
      businessType,
      contactPerson,
      email,
      phone,
      password,
      addressLine1,
      addressLine2,
      city,
      state,
      postalCode,
      country
    } = parsed.data;

    // Check existing email
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: 'An account with this email address already exists.'
        },
        { status: 409 }
      );
    }

    // Hash password with bcrypt cost 12
    const passwordHash = await bcrypt.hash(password, 12);

    // Atomic transaction creating Business + User + UserRole
    const result = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          companyName,
          gstin: gstin || null,
          businessType,
          addressLine1,
          addressLine2: addressLine2 || null,
          city,
          state,
          postalCode,
          country,
          verificationStatus: 'PENDING_APPROVAL'
        }
      });

      const user = await tx.user.create({
        data: {
          businessId: business.id,
          email,
          passwordHash,
          fullName: contactPerson,
          phone,
          isActive: true,
          isEmailVerified: false
        }
      });

      const customerRole = await tx.role.findUnique({
        where: { name: 'CUSTOMER_ADMIN' }
      });

      if (customerRole) {
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: customerRole.id
          }
        });
      }

      await tx.auditLog.create({
        data: {
          userId: user.id,
          module: 'businesses',
          action: 'register',
          recordId: business.id,
          details: JSON.stringify({ companyName, email, businessType })
        }
      });

      return { business, user };
    });

    return NextResponse.json(
      {
        success: true,
        message:
          'Business registration submitted successfully. Your account is currently under review by our administration team. You will be notified by email once approved.',
        data: {
          businessId: result.business.id,
          companyName: result.business.companyName,
          verificationStatus: result.business.verificationStatus
        }
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { success: false, error: 'Registration failed due to a server error. Please try again.' },
      { status: 500 }
    );
  }
}
