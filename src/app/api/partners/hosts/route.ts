import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getApiUser } from '@/lib/apiAuth';
import { sendHostApplicationReceivedEmail } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

type HostPayload = {
  userId?: string;
  businessName: string;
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

async function sendApplicationEmailSafely(options: {
  to: string;
  firstName?: string | null;
  businessName?: string | null;
  isResubmission?: boolean;
}) {
  try {
    await sendHostApplicationReceivedEmail(options);
  } catch (error) {
    console.error('Failed to send host application email:', error);
  }
}

// POST: Create or resubmit host application
export async function POST(req: Request) {
  try {
    const authUser = await getApiUser(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const data = (await req.json()) as HostPayload;

    if (!data.businessName?.trim()) {
      return NextResponse.json(
        { error: 'businessName is required' },
        { status: 400 }
      );
    }

    const userId = authUser.userId;
    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        email: true,
        role: { select: { name: true } },
      },
    });

    if (!userExists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const existingPartner = await prisma.partner.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (existingPartner?.approvalStatus === 'PENDING') {
      return NextResponse.json(
        {
          error: 'Your host application is already under review.',
          code: 'APPLICATION_PENDING',
        },
        { status: 409 }
      );
    }

    if (existingPartner?.approvalStatus === 'APPROVED') {
      return NextResponse.json(
        {
          error: 'You are already approved as a host.',
          code: 'HOST_ALREADY_APPROVED',
        },
        { status: 409 }
      );
    }

    const partnerPayload = {
      businessName: data.businessName.trim(),
      gstNumber: data.gstNumber || null,
      website: data.website || null,
      experienceBackground: data.experienceBackground || null,
      description: data.description || null,
      category: data.category || null,
      maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants.toString(), 10) : null,
      pricing: data.pricing || null,
      locationName: data.locationName || null,
      address: data.address || null,
      city: data.city || null,
      country: data.country || null,
      availability: data.availability || null,
      approvalStatus: 'PENDING' as const,
    };

    if (existingPartner?.approvalStatus === 'REJECTED') {
      const updatedPartner = await prisma.partner.update({
        where: { userId },
        data: partnerPayload,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      if (data.phone || data.bio) {
        await prisma.user.update({
          where: { id: userId },
          data: {
            ...(data.phone && { phone: data.phone }),
            ...(data.bio && { bio: data.bio }),
          },
        });
      }

      await sendApplicationEmailSafely({
        to: updatedPartner.user.email,
        firstName: updatedPartner.user.firstName,
        businessName: updatedPartner.businessName,
        isResubmission: true,
      });

      return NextResponse.json(
        {
          ...updatedPartner,
          submissionType: 'resubmitted',
          message: 'Application resubmitted successfully. It is now back under review.',
        },
        { status: 200 }
      );
    }

    const partner = await prisma.partner.create({
      data: {
        userId,
        ...partnerPayload,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (data.phone || data.bio) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...(data.phone && { phone: data.phone }),
          ...(data.bio && { bio: data.bio }),
        },
      });
    }

    await sendApplicationEmailSafely({
      to: partner.user.email,
      firstName: partner.user.firstName,
      businessName: partner.businessName,
      isResubmission: false,
    });

    return NextResponse.json(
      {
        ...partner,
        submissionType: 'new',
        message: 'Application submitted successfully. We will email you once it has been reviewed.',
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating partner:', error);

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
            email: true,
          },
        },
      },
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
  }
}

// PUT: Update Partner
export async function PUT(req: Request) {
  try {
    const data = (await req.json()) as {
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

    const existingPartner = await prisma.partner.findUnique({
      where: { userId: data.userId },
    });

    if (!existingPartner) {
      return NextResponse.json(
        { error: 'Partner not found' },
        { status: 404 }
      );
    }

    const updatedPartner = await prisma.partner.update({
      where: { userId: data.userId },
      data: {
        ...(data.businessName && { businessName: data.businessName }),
        ...(data.gstNumber !== undefined && { gstNumber: data.gstNumber }),
        ...(data.website !== undefined && { website: data.website }),
        ...(data.experienceBackground !== undefined && { experienceBackground: data.experienceBackground }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.maxParticipants !== undefined && {
          maxParticipants: data.maxParticipants ? parseInt(data.maxParticipants.toString(), 10) : null,
        }),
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
            email: true,
          },
        },
      },
    });

    return NextResponse.json(updatedPartner);
  } catch (error: any) {
    console.error('Error updating partner:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
