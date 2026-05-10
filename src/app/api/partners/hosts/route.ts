import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { sendHostApplicationNotificationToAdmin } from '@/lib/bookingNotifications';
export const dynamic = "force-dynamic";


// Initialize Prisma client
const prisma = new PrismaClient();

// POST: Create Partner
export async function POST(req: Request) {
  try {
    // Parse request body
    const data = await req.json() as {
      userId: string;
      businessName?: string;
      gstNumber?: string;
      website?: string;
      experienceBackground?: string;
      description?: string;
      category?: string;
      maxParticipants?: number;
      pricing?: string;
      locationName?: string;
      address?: string;
      city?: string;
      country?: string;
      availability?: string;
      phone?: string;
      bio?: string;
    };

    // Validate required fields
    if (!data.userId) {
      return NextResponse.json(
        { error: 'You must be logged in to submit a partner application.' },
        { status: 400 }
      );
    }

    // Check if user exists
    const userExists = await prisma.user.findUnique({
      where: { id: data.userId }
    });

    if (!userExists) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if partner already exists for this user
    const existingPartner = await prisma.partner.findUnique({
      where: { userId: data.userId }
    });

    if (existingPartner) {
      if (existingPartner.approvalStatus === 'REJECTED') {
        // If rejected, update the existing record and set to PENDING
        const updatedPartner = await prisma.partner.update({
          where: { userId: data.userId },
          data: {
            businessName: data.businessName || '',
            gstNumber: data.gstNumber || null,
            website: data.website || null,
            experienceBackground: data.experienceBackground || null,
            description: data.description || null,
            category: data.category || null,
            maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants.toString()) : null,
            pricing: data.pricing || null,
            locationName: data.locationName || null,
            address: data.address || null,
            city: data.city || null,
            country: data.country || null,
            availability: data.availability || null,
            approvalStatus: 'PENDING', // Reset status to PENDING for re-review
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        });
        
        // Update user phone and bio if provided
        if (data.phone || data.bio) {
          await prisma.user.update({
            where: { id: data.userId },
            data: {
              ...(data.phone && { phone: data.phone }),
              ...(data.bio && { bio: data.bio }),
            }
          });
        }

        // Send notification to admin about resubmission
        try {
          await sendHostApplicationNotificationToAdmin({
            applicantName: `${updatedPartner.user.firstName} ${updatedPartner.user.lastName}`.trim(),
            applicantEmail: updatedPartner.user.email,
            applicantPhone: data.phone,
            businessName: data.businessName,
            experienceType: data.category || undefined,
            location: data.locationName || undefined,
            city: data.city || undefined,
            country: data.country || undefined,
            pricing: data.pricing || undefined,
            maxParticipants: data.maxParticipants || undefined,
            description: data.description || undefined,
            website: data.website || undefined,
            applicationDate: new Date(),
          });
        } catch (emailError) {
          console.error('[Partner Application] Failed to send admin notification:', emailError);
          // Don't fail the request if email fails
        }

        return NextResponse.json(updatedPartner, { status: 200 });
      }

      return NextResponse.json(
        { error: 'Partner already exists for this user' },
        { status: 409 }
      );
    }

    // Create Partner
    const partner = await prisma.partner.create({
      data: {
        userId: data.userId,
        businessName: data.businessName || '',
        gstNumber: data.gstNumber || null,
        website: data.website || null,
        experienceBackground: data.experienceBackground || null,
        description: data.description || null,
        category: data.category || null,
        maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants.toString()) : null,
        pricing: data.pricing || null,
        locationName: data.locationName || null,
        address: data.address || null,
        city: data.city || null,
        country: data.country || null,
        availability: data.availability || null,
        approvalStatus: 'PENDING',
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Update user phone and bio if provided
    if (data.phone || data.bio) {
      await prisma.user.update({
        where: { id: data.userId },
        data: {
          ...(data.phone && { phone: data.phone }),
          ...(data.bio && { bio: data.bio }),
        }
      });
    }

    // Send notification to admin about new application
    try {
      await sendHostApplicationNotificationToAdmin({
        applicantName: `${partner.user.firstName} ${partner.user.lastName}`.trim(),
        applicantEmail: partner.user.email,
        applicantPhone: data.phone,
        businessName: data.businessName,
        experienceType: data.category || undefined,
        location: data.locationName || undefined,
        city: data.city || undefined,
        country: data.country || undefined,
        pricing: data.pricing || undefined,
        maxParticipants: data.maxParticipants || undefined,
        description: data.description || undefined,
        website: data.website || undefined,
        applicationDate: new Date(),
      });
    } catch (emailError) {
      console.error('[Partner Application] Failed to send admin notification:', emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json(partner, { status: 201 });

  } catch (error: any) {
    console.error('Error creating partner:', error);

    // Handle Prisma specific errors
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'A partner with this information already exists' },
        { status: 409 }
      );
    }

    if (error.code === 'P2003') {
      return NextResponse.json(
        { error: 'Invalid user reference' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// GET: Fetch Partner by userId
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    const partner = await prisma.partner.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!partner) {
      return NextResponse.json(
        { error: 'Partner not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(partner);

  } catch (error: any) {
    console.error('Error fetching partner:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// PUT: Update Partner
export async function PUT(req: Request) {
  try {
    const data = await req.json() as {
      userId: string;
      businessName?: string;
      gstNumber?: string;
      website?: string;
      experienceBackground?: string;
      description?: string;
      category?: string;
      maxParticipants?: number;
      pricing?: string;
      locationName?: string;
      address?: string;
      city?: string;
      country?: string;
      availability?: string;
      approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
    };

    if (!data.userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Check if partner exists
    const existingPartner = await prisma.partner.findUnique({
      where: { userId: data.userId }
    });

    if (!existingPartner) {
      return NextResponse.json(
        { error: 'Partner not found' },
        { status: 404 }
      );
    }

    // Update partner
    const updatedPartner = await prisma.partner.update({
      where: { userId: data.userId },
      data: {
        ...(data.businessName && { businessName: data.businessName }),
        ...(data.gstNumber !== undefined && { gstNumber: data.gstNumber }),
        ...(data.website !== undefined && { website: data.website }),
        ...(data.experienceBackground !== undefined && { experienceBackground: data.experienceBackground }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.maxParticipants !== undefined && { maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants.toString()) : null }),
        ...(data.pricing !== undefined && { pricing: data.pricing }),
        ...(data.locationName !== undefined && { locationName: data.locationName }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.country !== undefined && { country: data.country }),
        ...(data.availability !== undefined && { availability: data.availability }),
        ...(data.approvalStatus && { approvalStatus: data.approvalStatus }),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    return NextResponse.json(updatedPartner);

  } catch (error: any) {
    console.error('Error updating partner:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}