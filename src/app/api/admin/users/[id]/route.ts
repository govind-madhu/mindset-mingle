import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getApiUser, canModifyUser, isAdmin } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

const emptyToUndefined = (v: unknown) => {
  if (typeof v !== 'string') return v;
  const t = v.trim();
  return t.length === 0 ? undefined : t;
};

const updateUserSchema = z.object({
  // Treat empty strings as "not provided" to avoid spurious 400s from UI forms.
  firstName: z.preprocess(emptyToUndefined, z.string().min(2)).optional(),
  // Some existing users may have 1-character last names; allow min 1 when provided.
  lastName: z.preprocess(emptyToUndefined, z.string().min(1)).optional(),
  email: z.preprocess(emptyToUndefined, z.string().email()).optional(),
  role: z.enum(['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST', 'CUSTOMER']).optional(),
  phone: z.preprocess(emptyToUndefined, z.string()).optional(),
  password: z.preprocess(emptyToUndefined, z.string().min(8)).optional(),
  commissionPercentage: z
    .number({ invalid_type_error: 'commissionPercentage must be a number' })
    .min(0, 'Commission must be at least 0%')
    .max(100, 'Commission cannot exceed 100%')
    .optional(),
  countryId: z.preprocess(emptyToUndefined, z.string()).optional(),
  locationIds: z.array(z.string()).optional(),
  profilePicture: z.preprocess(emptyToUndefined, z.string().url()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DRAFT']).optional(),
  requesterRole: z.preprocess(emptyToUndefined, z.string()).optional(),
});

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    // Get authenticated user
    const apiUser = await getApiUser(request);
    if (!apiUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    console.log('[PUT /api/admin/users/:id] Incoming body:', { ...body, password: body?.password ? '***' : undefined });
    const validatedData = updateUserSchema.parse(body);
    console.log('[PUT /api/admin/users/:id] Parsed role/country/locations:', {
      role: validatedData.role,
      countryId: (validatedData as any).countryId,
      locationIds: (validatedData as any).locationIds,
    });
    const updateData: any = { ...validatedData };

    // Decode updater from auth-token cookie for audit trail
    if (apiUser.userId) {
      updateData.updatedById = apiUser.userId;
    }

    // If password is provided, hash it
    if (validatedData.password) {
      const saltRounds = 12;
      updateData.passwordHash = await bcrypt.hash(validatedData.password, saltRounds);
      delete updateData.password;
    }

    // If role is present, convert role name to roleId
    if (validatedData.role) {
      const roleRecord = await prisma.role.findUnique({ where: { name: validatedData.role } });
      if (!roleRecord) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }
      updateData.roleId = roleRecord.id;
      delete updateData.role;
    }

    const existingUser = await prisma.user.findUnique({ where: { id: params.id }, include: { role: { select: { name: true } } } });
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if requester can modify this user (ADMIN can edit anyone including CUSTOMER)
    const targetRole = existingUser.role?.name || '';
    if (!canModifyUser(apiUser.role, targetRole)) {
      return NextResponse.json({
        error: `You do not have permission to edit ${targetRole} users`
      }, { status: 403 });
    }

    // Role-based status change validation
    if (validatedData.status && validatedData.status !== existingUser.status) {
      const targetRole = existingUser.role?.name || '';

      if (apiUser.role === 'COUNTRY_HEAD') {
        // COUNTRY_HEAD can only deactivate SUBLOCATION_PARTNER and HOST
        if (!['SUBLOCATION_PARTNER', 'HOST'].includes(targetRole)) {
          return NextResponse.json({
            error: 'You can only change the status of SUBLOCATION_PARTNER and HOST users'
          }, { status: 403 });
        }
      } else if (apiUser.role === 'SUBLOCATION_PARTNER') {
        // SUBLOCATION_PARTNER can only deactivate HOSTs
        if (targetRole !== 'HOST') {
          return NextResponse.json({
            error: 'You can only change the status of HOST users'
          }, { status: 403 });
        }
      }
      // ADMIN can deactivate anyone (no restriction)
    }

    // If payload is for Location Head, mirror assignment fields on User
    if (validatedData.role === 'SUBLOCATION_PARTNER' || existingUser.role?.name === 'SUBLOCATION_PARTNER') {
      if (typeof validatedData.countryId !== 'undefined') {
        updateData.locationCountryId = validatedData.countryId ?? null;
      }
      if (Array.isArray(validatedData.locationIds)) {
        updateData.locationIds = validatedData.locationIds;
      }
    }
    // If payload is for Country Head, mirror only country assignment on User
    if (validatedData.role === 'COUNTRY_HEAD' || existingUser.role?.name === 'COUNTRY_HEAD') {
      if (typeof validatedData.countryId !== 'undefined') {
        updateData.locationCountryId = validatedData.countryId ?? null;
      }
    }

    // Remove transient request-only fields before updating Prisma model
    delete updateData.countryId;
    delete updateData.requesterRole;

    console.log('[PUT /api/admin/users/:id] Final updateData before prisma.user.update:', updateData);
    const user = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        commissionPercentage: true,
        profilePicture: true,
        role: true,
        createdAt: true,
      },
    });

    // If updating a Location Head, persist country and location assignments
    if (validatedData.role === 'SUBLOCATION_PARTNER' || existingUser.role?.name === 'SUBLOCATION_PARTNER') {
      const { countryId, locationIds } = validatedData as any;
      // Country access (optional): set to the provided countryId if present
      if (countryId) {
        try {
          await prisma.user.update({
            where: { id: params.id },
            data: { countries: { set: [{ id: countryId }] } },
          });
        } catch (e) { }
      }
      if (Array.isArray(locationIds)) {
        // 1) Assign selected locations to this user
        if (locationIds.length > 0) {
          await prisma.location.updateMany({
            where: { id: { in: locationIds } },
            data: { locationHeadId: params.id },
          });
        }

        // 2) Unassign locations previously assigned to this user but not selected now
        // Note: Requires Location.locationHeadId to be nullable in schema
        try {
          await prisma.location.updateMany({
            where: {
              locationHeadId: params.id,
              id: { notIn: locationIds.length > 0 ? locationIds : ['__none__'] },
            },
            data: { locationHeadId: null as unknown as string },
          });
        } catch (e) {
          // If schema does not allow nulls, log and continue without unassigning
          console.warn('[PUT /api/admin/users/:id] Skipped unassigning locations (locationHeadId non-nullable). Consider making it nullable to fully resync assignments.');
        }
      }
    }
    // If updating a Country Head, optionally link country access (no locations involved)
    if (validatedData.role === 'COUNTRY_HEAD' || existingUser.role?.name === 'COUNTRY_HEAD') {
      const { countryId } = validatedData as any;
      if (countryId) {
        try {
          await prisma.user.update({
            where: { id: params.id },
            data: { countries: { set: [{ id: countryId }] } },
          });

          // Must also update the Country record's countryHeadId for commission logic
          await prisma.country.update({
            where: { id: countryId },
            data: { countryHeadId: params.id },
          });
        } catch (e) {
          console.error("Failed to update Country assignment:", e);
        }
      }
    }
    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input data', details: error.errors }, { status: 400 });
    }
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    console.log(`[DELETE /api/admin/users/${params.id}] Starting delete operation`);

    // Get authenticated user
    const apiUser = await getApiUser(request);
    if (!apiUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only ADMIN can delete users
    if (!isAdmin(apiUser.role)) {
      return NextResponse.json({ error: 'Forbidden: only administrators can delete users' }, { status: 403 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        role: { select: { name: true } },
        accounts: { select: { provider: true } },
        sessions: { select: { id: true } },
      },
    });

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isGoogleUser = existingUser.accounts.some(acc => acc.provider === 'google');
    console.log(`[DELETE] User: ${existingUser.email}, Role: ${existingUser.role?.name}, Auth: ${isGoogleUser ? 'Google OAuth' : 'Custom JWT'}`);
    console.log(`[DELETE] Accounts: ${existingUser.accounts.length}, Sessions: ${existingUser.sessions.length}`);
    // If the user is a SUBLOCATION_PARTNER, try to unassign their locations before deleting
    if (existingUser.role?.name === 'SUBLOCATION_PARTNER') {
      try {
        // Clear mirrored assignment fields on User
        await prisma.user.update({
          where: { id: params.id },
          data: { locationIds: [], locationCountryId: null as unknown as string },
        });
      } catch { }
      try {
        // Unassign all locations currently pointing to this user
        await prisma.location.updateMany({
          where: { locationHeadId: params.id },
          data: { locationHeadId: null as unknown as string },
        });
      } catch (e) {
        // Most likely locationHeadId is non-nullable; cannot unassign
        return NextResponse.json(
          {
            error:
              'Cannot delete Location Head while locations are assigned. Please unassign locations first or make locationHeadId nullable.',
          },
          { status: 400 }
        );
      }
    }

    // If the user is a HOST, check for and handle related records
    if (existingUser.role?.name === 'HOST') {
      try {
        // Count related experiences and events
        const experienceCount = await prisma.experience.count({ where: { hostId: params.id } });
        const eventCount = await prisma.event.count({ where: { hostId: params.id } });

        if (experienceCount > 0 || eventCount > 0) {
          return NextResponse.json(
            {
              error: `Cannot delete HOST user. This host has ${experienceCount} experience(s) and ${eventCount} event(s). Please reassign or delete them first.`,
            },
            { status: 400 }
          );
        }
      } catch (e) {
        console.error('Error checking HOST dependencies:', e);
        return NextResponse.json(
          { error: 'Failed to check HOST dependencies before deletion' },
          { status: 500 }
        );
      }
    }

    // Clean up dependent records that have FK to user before deleting
    try {
      await prisma.passwordResetToken.deleteMany({ where: { userId: params.id } });
      console.log('[DELETE] Cleaned up password reset tokens');
    } catch (e) {
      console.warn('[DELETE] Failed to clean password reset tokens:', e);
    }

    // Delete user (CASCADE will handle Account and Session records)
    await prisma.user.delete({ where: { id: params.id } });
    console.log(`[DELETE] Successfully deleted user ${existingUser.email}`);

    return NextResponse.json({ message: 'User deleted successfully' }, { status: 200 });
  } catch (error: any) {
    console.error('[DELETE] Error deleting user:', error);

    // Check for common Prisma errors
    if (error.code === 'P2003') {
      return NextResponse.json({
        error: 'Cannot delete user due to existing references. Please remove all related records first.'
      }, { status: 400 });
    }

    return NextResponse.json({
      error: 'Failed to delete user',
      details: error.message
    }, { status: 500 });
  }
}
