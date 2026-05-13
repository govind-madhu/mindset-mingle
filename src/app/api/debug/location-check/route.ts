import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

/**
 * Debug endpoint to check location head assignments and pending experiences
 * Usage: /api/debug/location-check?userId=<userId>
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId parameter required' }, { status: 400 });
    }

    // Get user details
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Find locations managed by this user
    const managedLocations = await prisma.location.findMany({
      where: { locationHeadId: userId },
      select: {
        id: true,
        name: true,
        countryId: true,
        country: {
          select: {
            id: true,
            name: true,
          }
        }
      }
    });

    // Find all pending experiences in those locations
    const locationIds = managedLocations.map(l => l.id);
    const pendingExperiences = await prisma.experience.findMany({
      where: {
        locationId: { in: locationIds },
        status: 'PENDING'
      },
      select: {
        id: true,
        title: true,
        status: true,
        locationId: true,
        createdAt: true,
        location: {
          select: {
            id: true,
            name: true,
          }
        },
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Find ALL experiences in those locations (for comparison)
    const allExperiences = await prisma.experience.findMany({
      where: {
        locationId: { in: locationIds }
      },
      select: {
        id: true,
        title: true,
        status: true,
        locationId: true,
      }
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role,
      },
      managedLocations: managedLocations.map(l => ({
        id: l.id,
        name: l.name,
        country: l.country.name,
      })),
      experienceStats: {
        totalInManagedLocations: allExperiences.length,
        pendingCount: pendingExperiences.length,
        byStatus: {
          pending: allExperiences.filter(e => e.status === 'PENDING').length,
          active: allExperiences.filter(e => e.status === 'ACTIVE').length,
          inactive: allExperiences.filter(e => e.status === 'INACTIVE').length,
          draft: allExperiences.filter(e => e.status === 'DRAFT').length,
          rejected: allExperiences.filter(e => e.status === 'REJECTED').length,
        }
      },
      pendingExperiences: pendingExperiences.map(e => ({
        id: e.id,
        title: e.title,
        status: e.status,
        location: e.location.name,
        host: `${e.host.firstName} ${e.host.lastName} (${e.host.email})`,
        createdAt: e.createdAt,
      })),
      debugInfo: {
        locationIdsChecked: locationIds,
        message: managedLocations.length === 0 
          ? 'This user is not assigned as location head for any location'
          : `This user manages ${managedLocations.length} location(s)`
      }
    });
  } catch (error) {
    console.error('[location-check] Error:', error);
    return NextResponse.json({
      error: 'Failed to check location assignment',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
