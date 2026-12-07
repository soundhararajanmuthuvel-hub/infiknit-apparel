import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'users:view');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search')?.trim() || '';

    const where: any = {};
    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } }
      ];
    }

    const [users, roles, permissions] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          isActive: true,
          isEmailVerified: true,
          updatedAt: true,
          createdAt: true,
          userRoles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: true }
                  }
                }
              }
            }
          }
        }
      }),
      prisma.role.findMany({
        orderBy: { name: 'asc' },
        include: {
          permissions: { include: { permission: true } }
        }
      }),
      prisma.permission.findMany({
        orderBy: [{ module: 'asc' }, { action: 'asc' }]
      })
    ]);

    return NextResponse.json({
      success: true,
      data: { users, roles, permissions }
    });
  } catch (error) {
    console.error('Admin users GET error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load users.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission(req, 'users:create');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { fullName, email, phone, password, roleId, customRoleName, permissionIds, isActive } = body;

    if (!fullName?.trim() || !email?.trim() || !password || password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Full name, valid email, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    if (!roleId && !customRoleName?.trim()) {
      return NextResponse.json(
        { success: false, error: 'A roleId or customRoleName is required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ success: false, error: 'A user with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.$transaction(async (tx) => {
      let targetRoleId = roleId;

      if (targetRoleId) {
        const targetRole = await tx.role.findUnique({ where: { id: targetRoleId } });
        if (!targetRole) {
          throw new Error('INVALID_ROLE');
        }
        if (targetRole.name === 'SUPER_ADMIN' && session.role !== 'SUPER_ADMIN') {
          throw new Error('FORBIDDEN_SUPER_ADMIN');
        }
      }

      if (!targetRoleId && customRoleName?.trim() && Array.isArray(permissionIds)) {
        if (permissionIds.length > 0) {
          const dbPerms = await tx.permission.findMany({
            where: { id: { in: permissionIds } }
          });
          if (dbPerms.length !== permissionIds.length) {
            throw new Error('INVALID_PERMISSIONS');
          }
          if (session.role !== 'SUPER_ADMIN') {
            const unauthorized = dbPerms.some((p) => !session.permissions.includes(p.slug as any));
            if (unauthorized) {
              throw new Error('FORBIDDEN_PERMISSIONS');
            }
          }
        }

        const role = await tx.role.create({
          data: {
            name: customRoleName.trim().toUpperCase().replace(/\s+/g, '_'),
            description: `Custom role for ${fullName.trim()}`
          }
        });
        if (permissionIds.length > 0) {
          await tx.rolePermission.createMany({
            data: permissionIds.map((pid: string) => ({ roleId: role.id, permissionId: pid }))
          });
        }
        targetRoleId = role.id;
      }

      const user = await tx.user.create({
        data: {
          fullName: fullName.trim(),
          email: normalizedEmail,
          phone: phone?.trim() || '',
          passwordHash,
          isActive: isActive !== undefined ? Boolean(isActive) : true,
          isEmailVerified: true
        }
      });

      if (targetRoleId) {
        await tx.userRole.create({
          data: { userId: user.id, roleId: targetRoleId }
        });
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'create',
          module: 'users',
          recordId: user.id,
          details: JSON.stringify({ email: user.email, roleId: targetRoleId }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return user;
    });

    return NextResponse.json({ success: true, data: { id: created.id, email: created.email } }, { status: 201 });
  } catch (error: any) {
    if (error?.message === 'FORBIDDEN_SUPER_ADMIN' || error?.message === 'FORBIDDEN_PERMISSIONS') {
      return NextResponse.json({ success: false, error: 'Insufficient privileges to assign requested role or permissions.' }, { status: 403 });
    }
    if (error?.message === 'INVALID_ROLE' || error?.message === 'INVALID_PERMISSIONS') {
      return NextResponse.json({ success: false, error: 'Invalid role or permission selection.' }, { status: 400 });
    }
    console.error('Admin users POST error:', error);
    return NextResponse.json({ success: false, error: 'Failed to create user.' }, { status: 500 });
  }
}
