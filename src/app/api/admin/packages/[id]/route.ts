import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

function getUserContext(req: NextRequest): { userId: string | null; userRole: string | null } {
  const { searchParams } = new URL(req.url);
  const qpUserId = searchParams.get('userId');
  const qpUserRole = searchParams.get('userRole');
  if (qpUserId && qpUserRole) return { userId: qpUserId, userRole: qpUserRole };

  const cookie = req.cookies.get('user')?.value;
  if (cookie) {
    try {
      const parsed = JSON.parse(decodeURIComponent(cookie));
      return {
        userId: parsed?.id ? String(parsed.id) : null,
        userRole: parsed?.role ? String(parsed.role) : null,
      };
    } catch {
      // ignore
    }
  }
  return { userId: null, userRole: null };
}

async function assertCanMutatePackage(req: NextRequest, packageId: string) {
  const { userId, userRole } = getUserContext(req);
  if (!userId || !userRole) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (userRole === 'ADMIN') return null;

  const pkg = await prisma.experiencePackage.findUnique({
    where: { id: packageId },
    select: {
      id: true,
      experience: { select: { createdById: true, hostId: true } },
    },
  });
  if (!pkg) {
    return NextResponse.json({ error: 'Package not found' }, { status: 404 });
  }

  const creatorId = pkg.experience?.createdById || pkg.experience?.hostId || null;
  if (!creatorId || creatorId !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return null;
}

// PUT /api/admin/packages/[id]
const updatePackageSchema = z.object({
  experienceId: z.string().min(1, 'Experience is required').optional(),
  name: z.string().min(2, 'Package name must be at least 2 characters').optional(),
  duration: z.string().min(1, 'Duration is required').optional(),
  pricePerPerson: z.number().positive('Price must be positive').optional(),
  maxParticipants: z.number().int().positive('Max participants must be a positive integer').optional(),
  description: z.string().min(3, 'Description must be at least 3 characters').optional(),
  inclusions: z.array(z.string()).min(1, 'At least one inclusion is required').optional(),
  notIncluded: z.array(z.string()).min(1, 'At least one not included item is required').optional(),
  schedule: z.array(z.string()).min(1, 'At least one schedule item is required').optional(),
  highlights: z.array(z.string()).min(1, 'At least one highlight is required').optional(),
});

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authErr = await assertCanMutatePackage(request, params.id);
    if (authErr) return authErr;

    const body = await request.json();
    const validatedData = updatePackageSchema.parse(body);

    // Check if package exists
    const existingPackage = await prisma.experiencePackage.findUnique({
      where: { id: params.id },
    });

    if (!existingPackage) {
      return NextResponse.json(
        { error: 'Package not found' },
        { status: 404 }
      );
    }

    // If experienceId is being updated, check if the new experience exists
    if (validatedData.experienceId) {
      const experience = await prisma.experience.findUnique({
        where: { id: validatedData.experienceId },
      });

      if (!experience) {
        return NextResponse.json(
          { error: 'Experience not found' },
          { status: 404 }
        );
      }
    }

    // Update package
    const updatedPackage = await prisma.experiencePackage.update({
      where: { id: params.id },
      data: validatedData,
      include: {
        experience: {
          select: {
            id: true,
            title: true,
            country: {
              select: {
                name: true,
              },
            },
            location: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(updatedPackage);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating package:', error);
    return NextResponse.json(
      { error: 'Failed to update package' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/packages/[id]
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authErr = await assertCanMutatePackage(request, params.id);
    if (authErr) return authErr;

    console.log('[DELETE Package] Attempting to delete package:', params.id);
    
    // Check if package exists
    const existingPackage = await prisma.experiencePackage.findUnique({
      where: { id: params.id },
    });

    if (!existingPackage) {
      console.log('[DELETE Package] Package not found:', params.id);
      return NextResponse.json(
        { error: 'Package not found' },
        { status: 404 }
      );
    }

    console.log('[DELETE Package] Package found:', existingPackage.name);

    // Check if package has any bookings
    const bookingsCount = await prisma.booking.count({
      where: { packageId: params.id },
    });

    console.log('[DELETE Package] Bookings count:', bookingsCount);

    if (bookingsCount > 0) {
      // Cannot delete package with bookings - return error with suggestion
      console.log('[DELETE Package] Cannot delete - has bookings');
      return NextResponse.json(
        { 
          error: 'Cannot delete package with existing bookings',
          details: `This package has ${bookingsCount} booking(s). Please cancel all bookings first or contact support.`
        },
        { status: 400 }
      );
    }

    // Hard delete if no bookings
    console.log('[DELETE Package] Deleting package...');
    await prisma.experiencePackage.delete({
      where: { id: params.id },
    });

    console.log('[DELETE Package] Package deleted successfully');
    return NextResponse.json({ message: 'Package deleted successfully' });
  } catch (error) {
    console.error('[DELETE Package] Error deleting package:', error);
    console.error('[DELETE Package] Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    
    return NextResponse.json(
      { 
        error: 'Failed to delete package',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}