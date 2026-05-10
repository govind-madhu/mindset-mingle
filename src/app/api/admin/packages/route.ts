import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '@/lib/apiAuth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// GET /api/admin/packages
export async function GET(request: NextRequest) {
  try {
    // Require authentication
    const authResult = await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']);
    if (authResult.error) return authResult.error;
    
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userRole = searchParams.get('userRole');
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');

    const page = pageParam ? Math.max(1, Number(pageParam) || 1) : null;
    const limit = limitParam ? Math.max(1, Math.min(100, Number(limitParam) || 10)) : null;

    // Mirror the role-based filtering used in `/api/experiences`,
    // but applied through the `experience` relation.
    let whereClause: any = {};

    if (userId && userRole && userRole !== 'ADMIN') {
      if (userRole === 'COUNTRY_HEAD') {
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId },
          select: { id: true },
        });
        if (country) {
          whereClause = { experience: { countryId: country.id } };
        } else {
          // No assigned country -> no packages
          whereClause = { id: '__nope__' };
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId },
          select: { id: true },
        });
        if (location) {
          whereClause = { experience: { locationId: location.id } };
        } else {
          whereClause = { id: '__nope__' };
        }
      } else if (userRole === 'HOST') {
        whereClause = { experience: { hostId: userId } };
      }
    }

    const baseQuery = {
      where: whereClause,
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
      orderBy: {
        createdAt: 'desc',
      },
    } as const;

    // If pagination params are present, return a paginated shape.
    // Otherwise, keep legacy array response for compatibility.
    if (page && limit) {
      const [total, packages] = await Promise.all([
        prisma.experiencePackage.count({ where: (baseQuery as any).where }),
        prisma.experiencePackage.findMany({
          ...(baseQuery as any),
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);

      return NextResponse.json({
        packages,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    }

    const packages = await prisma.experiencePackage.findMany(baseQuery as any);
    return NextResponse.json(packages);
  } catch (error) {
    console.error('Error fetching packages:', error);
    // Return empty array instead of error to prevent frontend issues
    return NextResponse.json([]);
  }
}

// POST /api/admin/packages
const createPackageSchema = z.object({
  experienceId: z.string().min(1, 'Experience is required'),
  name: z.string().min(2, 'Package name must be at least 2 characters'),
  duration: z.string().min(1, 'Duration is required'),
  pricePerPerson: z.number().positive('Price must be positive'),
  maxParticipants: z.number().int().positive('Max participants must be a positive integer'),
  description: z.string().min(3, 'Description must be at least 3 characters'),
  inclusions: z.array(z.string()).min(1, 'At least one inclusion is required'),
  notIncluded: z.array(z.string()).min(1, 'At least one not included item is required'),
  schedule: z.array(z.string()).min(1, 'At least one schedule item is required'),
  highlights: z.array(z.string()).min(1, 'At least one highlight is required'),
});

export async function POST(request: Request) {
  try {    // Require authentication
    await requireAuth(request, ['ADMIN', 'SUPER_ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST']);    const body = await request.json();
    const validatedData = createPackageSchema.parse(body);

    // Check if experience exists
    const experience = await prisma.experience.findUnique({
      where: { id: validatedData.experienceId },
    });

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 }
      );
    }

    // Create new package
    const packageData = await prisma.experiencePackage.create({
      data: {
        experienceId: validatedData.experienceId,
        name: validatedData.name,
        duration: validatedData.duration,
        pricePerPerson: validatedData.pricePerPerson,
        maxParticipants: validatedData.maxParticipants,
        description: validatedData.description,
        inclusions: validatedData.inclusions,
        notIncluded: validatedData.notIncluded,
        schedule: validatedData.schedule,
        highlights: validatedData.highlights,
      },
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

    return NextResponse.json(packageData, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating package:', error);
    return NextResponse.json(
      { error: 'Failed to create package' },
      { status: 500 }
    );
  }
}