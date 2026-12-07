import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@infiknit/database';
import { requirePermission } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await requirePermission(req, 'users:edit');
    if ('errorResponse' in auth) return auth.errorResponse;
    const { session } = auth;

    const body = await req.json();
    const { fullName, phone, isActive, roleId, password } = body;

    // Prevent users from changing their own role or deactivating themselves
    if (params.id === session.userId && (roleId !== undefined || isActive === false)) {
      return NextResponse.json(
        { success: false, error: 'You cannot change your own role or deactivate your own account.' },
        { status: 403 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: params.id },
      include: { userRoles: { include: { role: true } } }
    });
    if (!target) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    const isTargetSuperAdmin = target.userRoles.some((ur) => ur.role.name === 'SUPER_ADMIN');
    if (isTargetSuperAdmin && session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Only a Super Admin can modify another Super Admin account.' },
        { status: 403 }
      );
    }

    const updateData: any = {};
    if (fullName !== undefined) updateData.fullName = fullName.trim();
    if (phone !== undefined) updateData.phone = phone?.trim() || null;
    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
      if (!isActive) updateData.refreshTokenHash = null; // Revoke session on deactivation
    }
    if (password && password.length >= 6) {
      updateData.passwordHash = await bcrypt.hash(password, 12);
      updateData.refreshTokenHash = null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (roleId) {
        const targetRole = await tx.role.findUnique({ where: { id: roleId } });
        if (!targetRole) {
          throw new Error('INVALID_ROLE');
        }
        if (targetRole.name === 'SUPER_ADMIN' && session.role !== 'SUPER_ADMIN') {
          throw new Error('FORBIDDEN_SUPER_ADMIN');
        }
      }

      if (isTargetSuperAdmin && (isActive === false || (roleId && !target.userRoles.some((ur) => ur.roleId === roleId && ur.role.name === 'SUPER_ADMIN')))) {
        const activeSuperAdmins = await tx.user.count({
          where: {
            isActive: true,
            userRoles: { some: { role: { name: 'SUPER_ADMIN' } } }
          }
        });
        if (activeSuperAdmins <= 1) {
          throw new Error('LAST_SUPER_ADMIN');
        }
      }

      const u = await tx.user.update({
        where: { id: params.id },
        data: updateData
      });

      if (roleId) {
        await tx.userRole.deleteMany({ where: { userId: params.id } });
        await tx.userRole.create({ data: { userId: params.id, roleId } });
        await tx.user.update({ where: { id: params.id }, data: { refreshTokenHash: null } });
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: 'edit',
          module: 'users',
          recordId: params.id,
          details: JSON.stringify({ updatedFields: Object.keys(updateData), roleId }),
          ipAddress: req.headers.get('x-forwarded-for') || req.ip || '127.0.0.1',
          userAgent: req.headers.get('user-agent') || 'Admin UI'
        }
      });

      return u;
    });

    return NextResponse.json({ success: true, data: { id: updated.id } });
  } catch (error: any) {
    if (error?.message === 'FORBIDDEN_SUPER_ADMIN') {
      return NextResponse.json({ success: false, error: 'Only a Super Admin can assign the SUPER_ADMIN role.' }, { status: 403 });
    }
    if (error?.message === 'INVALID_ROLE') {
      return NextResponse.json({ success: false, error: 'Invalid role selected.' }, { status: 400 });
    }
    if (error?.message === 'LAST_SUPER_ADMIN') {
      return NextResponse.json({ success: false, error: 'Cannot deactivate or demote the last active Super Admin account.' }, { status: 400 });
    }
    console.error('Admin user PATCH error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update user.' }, { status: 500 });
  }
}
