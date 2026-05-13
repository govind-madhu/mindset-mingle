import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { sendExperienceApprovalNotification, sendExperienceRejectionNotification } from '@/lib/bookingNotifications';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const experience = await prisma.experience.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        shortDescription: true,
        venueLink: true,
        price: true,
        duration: true,
        maxParticipants: true,
        category: true,
        language: true,
        isFeatured: true,
        status: true,
        isDeactivated: true,
        requirements: true,
        includes: true,
        highlights: true,
        paymentMethod: true,
        imageUrl: true,
        thumbnailUrl: true,
        // notIncluded: true,
        // experienceDate: true, // Add experienceDate field
        createdAt: true,
        updatedAt: true,
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profilePicture: true,
            bio: true,
            commissionPercentage: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        country: {
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
          },
        },
        media: {
          select: {
            id: true,
            url: true,
            type: true,
          },
        },
        packages: {
          select: {
            id: true,
            name: true,
            duration: true,
            pricePerPerson: true,
            maxParticipants: true,
            inclusions: true,
            notIncluded: true,
            schedule: true,
            description: true,
            highlights: true,
          },
        },
        reviews: {
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profilePicture: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        availability: {
          select: {
            id: true,
            day: true,
            startTime: true,
            endTime: true,
            slotsAvailable: true,
            blackoutDates: true,
          },
        },
      },
    });

    if (!experience) {
      return NextResponse.json(
        { error: 'Experience not found' },
        { status: 404 }
      );
    }

    // Calculate average rating

    const exp: any = experience;
    const avgRating = exp.reviews && exp.reviews.length > 0
      ? exp.reviews.reduce((sum: number, review: any) => sum + review.rating, 0) / exp.reviews.length
      : 0;

    // Get the lowest package price or use experience price
    const lowestPrice = exp.packages && exp.packages.length > 0
      ? Math.min(...exp.packages.map((pkg: any) => pkg.pricePerPerson))
      : exp.price;

    const formattedExperience = {
      id: exp.id,
      title: exp.title,
      description: exp.description,
      shortDescription: exp.shortDescription,
      venueLink: exp.venueLink,
      price: lowestPrice,
      duration: exp.duration,
      maxParticipants: exp.maxParticipants,
      category: exp.category,
      language: exp.language,
      isFeatured: exp.isFeatured,
      status: exp.status,
      isDeactivated: exp.isDeactivated,
      highlights: exp.highlights,
      notIncluded: exp.notIncluded,
      paymentMethod: exp.paymentMethod,
      imageUrl: exp.media?.find((m: any) => m.type === 'THUMBNAIL')?.url || exp.thumbnailUrl || exp.imageUrl || exp.media?.[0]?.url,
      images: exp.media?.filter((m: any) => m.type === 'IMAGE').map((m: any) => m.url) || [],
      experienceDate: exp.experienceDate,
      locationName: `${exp.location?.name || 'Unknown'}, ${exp.country?.name || 'Unknown'}`,
      host: exp.host ? {
        id: exp.host.id,
        name: `${exp.host.firstName || ''} ${exp.host.lastName || ''}`.trim(),
        profilePicture: exp.host.profilePicture,
        bio: exp.host.bio,
        commissionPercentage: exp.host.commissionPercentage,
      } : null,
      country: exp.country,
      location: exp.location,
      media: exp.media,
      requirements: exp.requirements,
      includes: exp.includes,
      schedule: exp.schedule,
      packages: exp.packages,
      availability: exp.availability,
      reviews: exp.reviews,
      avgRating,
      reviewCount: exp.reviews ? exp.reviews.length : 0,
      createdAt: exp.createdAt,
      updatedAt: exp.updatedAt,
    };

    return NextResponse.json(formattedExperience);
  } catch (error) {
    console.error('Error fetching experience:', error);
    return NextResponse.json(
      { error: 'Failed to fetch experience' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
    // AuthZ: only ADMIN or creator/host can update (including deactivate/status changes)
    const { searchParams } = new URL(req.url);
    const qpUserId = searchParams.get('userId');
    const qpUserRole = searchParams.get('userRole');
    const cookie = req.cookies.get('user')?.value;
    const cookieUser = (() => {
      if (!cookie) return null;
      try {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        return { id: parsed?.id ? String(parsed.id) : null, role: parsed?.role ? String(parsed.role) : null };
      } catch {
        return null;
      }
    })();
    const effectiveUserId = qpUserId || cookieUser?.id || null;
    const effectiveUserRole = qpUserRole || cookieUser?.role || null;
    if (!effectiveUserId || !effectiveUserRole) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existingExperience = await prisma.experience.findUnique({
      where: { id },
      select: { 
        id: true, 
        hostId: true, 
        createdById: true,
        locationId: true, // Need location to check Location Head permissions
        status: true, // Need previous status to detect changes
        host: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          }
        }
      },
    });
    if (!existingExperience) {
      return NextResponse.json({ error: 'Experience not found' }, { status: 404 });
    }
    
    // Authorization check
    let isAuthorized = false;
    if (effectiveUserRole === 'ADMIN') {
      isAuthorized = true;
    } else if (effectiveUserRole === 'SUBLOCATION_PARTNER') {
      // Location Head can approve experiences in their assigned location
      const location = await prisma.location.findUnique({
        where: { id: existingExperience.locationId },
        select: { locationHeadId: true }
      });
      if (location?.locationHeadId === effectiveUserId) {
        isAuthorized = true;
      }
    }
    
    // Check if user is the creator/host
    if (!isAuthorized) {
      const creatorId = (existingExperience as any).createdById || existingExperience.hostId || null;
      if (creatorId && creatorId === effectiveUserId) {
        isAuthorized = true;
      }
    }
    
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Forbidden: You do not have permission to modify this experience' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      description,
      shortDescription,
      price,
      category,
      language,
      duration,
      maxParticipants,
      requirements,
      includes,
      // notIncluded, // Add notIncluded field
      hostId,
      countryId,
      locationId,
      imageUrl,
      // experienceDate, // Add experienceDate field
      // experienceDate, // Add experienceDate field
      status, // Add status field
      isDeactivated,
      highlights,
    } = body;

    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({
        error: 'Title, description, price, hostId, countryId, and locationId are required'
      }, { status: 400 });
    }

    // Detect status change for notifications
    const previousStatus = existingExperience.status;
    const statusChanged = status && status !== previousStatus;

    // Update experience
    const experience = await prisma.experience.update({
      where: { id },
      data: {
        title,
        description,
        shortDescription: shortDescription || description.substring(0, 100),
        price: parseFloat(price),
        category: category !== undefined ? (typeof category === 'string'
          ? [category]
          : Array.isArray(category)
            ? category
            : []) : undefined,
        language: language || undefined,
        duration: duration || undefined,
        maxParticipants: maxParticipants !== undefined ? parseInt(maxParticipants) : undefined,
        // requirements: requirements || [],
        includes: includes !== undefined ? includes : undefined,
        highlights: highlights !== undefined ? highlights : undefined,
        paymentMethod: body.paymentMethod || 'BOTH',
        // notIncluded: notIncluded || [], // Add notIncluded field
        hostId,
        countryId,
        locationId,
        // experienceDate: experienceDate ? new Date(experienceDate) : null, // Add experienceDate handling
        // experienceDate: experienceDate ? new Date(experienceDate) : null, // Add experienceDate handling
        status, // Add status field
        isDeactivated: isDeactivated !== undefined ? isDeactivated : undefined,
      },
    });

    // Update or create media record if imageUrl is provided
    if (imageUrl) {
      const existingMedia = await prisma.media.findFirst({
        where: { experienceId: id }
      });

      if (existingMedia) {
        await prisma.media.update({
          where: { id: existingMedia.id },
          data: { url: imageUrl, type: 'IMAGE' },
        });
      } else {
        await prisma.media.create({
          data: {
            url: imageUrl,
            type: 'IMAGE',
            experienceId: id,
          },
        });
      }
    }

    // Send notification emails if status changed and admin/location head is making the change
    if (statusChanged && (effectiveUserRole === 'ADMIN' || effectiveUserRole === 'SUBLOCATION_PARTNER') && existingExperience.host) {
      const hostName = `${existingExperience.host.firstName || ''} ${existingExperience.host.lastName || ''}`.trim() || 'Host';
      const hostEmail = existingExperience.host.email;

      try {
        if (status === 'ACTIVE' && previousStatus === 'PENDING') {
          // Experience was approved
          await sendExperienceApprovalNotification({
            hostEmail,
            hostName,
            experienceTitle: title,
            experienceId: id,
          });
        } else if (status === 'REJECTED') {
          // Experience was rejected
          await sendExperienceRejectionNotification({
            hostEmail,
            hostName,
            experienceTitle: title,
            experienceId: id,
          });
        }
      } catch (emailError) {
        console.error('[experiences] Failed to send notification email:', emailError);
        // Don't fail the update if email fails
      }
    }

    return NextResponse.json({
      message: 'Experience updated successfully',
      experience: {
        id: experience.id,
        title: experience.title,
        description: experience.description,
        price: experience.price,
      }
    });
  } catch (error) {
    console.error('Error updating experience:', error);
    return NextResponse.json({ error: 'Failed to update experience' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  try {
    // AuthZ: only ADMIN or creator/host can delete
    const { searchParams } = new URL(req.url);
    const qpUserId = searchParams.get('userId');
    const qpUserRole = searchParams.get('userRole');
    const cookie = req.cookies.get('user')?.value;
    const cookieUser = (() => {
      if (!cookie) return null;
      try {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        return { id: parsed?.id ? String(parsed.id) : null, role: parsed?.role ? String(parsed.role) : null };
      } catch {
        return null;
      }
    })();
    const effectiveUserId = qpUserId || cookieUser?.id || null;
    const effectiveUserRole = qpUserRole || cookieUser?.role || null;
    if (!effectiveUserId || !effectiveUserRole) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existingExperience = await prisma.experience.findUnique({
      where: { id },
      select: { id: true, hostId: true, createdById: true },
    });
    if (!existingExperience) {
      return NextResponse.json({ error: 'Experience not found' }, { status: 404 });
    }
    if (effectiveUserRole !== 'ADMIN') {
      const creatorId = (existingExperience as any).createdById || existingExperience.hostId || null;
      if (!creatorId || creatorId !== effectiveUserId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Delete associated media first
    await prisma.media.deleteMany({
      where: { experienceId: id }
    });

    // Delete the experience
    await prisma.experience.delete({
      where: { id }
    });

    return NextResponse.json({ message: 'Experience deleted successfully' });
  } catch (error) {
    console.error('Error deleting experience:', error);
    return NextResponse.json({ error: 'Failed to delete experience' }, { status: 500 });
  }
}