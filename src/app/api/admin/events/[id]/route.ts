import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

// GET /api/admin/events/[id] - Get a specific event
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database - INCLUDE ROLE RELATION
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        role: true,
      },
    });

    if (!user || !user.role || !['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role.name)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const event = await prisma.event.findUnique({
      where: { id: Number(params.id) },
      include: {
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            locationHeadId: true,
            country: {
              select: {
                name: true,
                countryHeadId: true,
              },
            },
          },
        },
        bookings: {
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
        },
        media: true,
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Role-based access control - USE user.role.name
    if (user.role!.name === 'COUNTRY_HEAD') {
      if (event.location.country.countryHeadId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role!.name === 'SUBLOCATION_PARTNER') {
      if (event.location.locationHeadId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role!.name === 'HOST') {
      if (event.hostId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    return NextResponse.json({ event });
  } catch (error) {
    console.error('Error fetching event:', error);
    return NextResponse.json(
      { error: 'Failed to fetch event' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/events/[id] - Update a specific event
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database - INCLUDE ROLE RELATION
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        role: true,
      },
    });

    if (!user || !user.role || !['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role.name)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { status, ...updateData } = body;

    // Get existing event
    const existingEvent = await prisma.event.findUnique({
      where: { id: Number(params.id) },
      include: {
        location: {
          include: {
            country: true,
          },
        },
      },
    });

    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Role-based access control - USE user.role.name
    if (user.role!.name === 'COUNTRY_HEAD') {
      if (existingEvent.location.country.countryHeadId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role!.name === 'SUBLOCATION_PARTNER') {
      if (existingEvent.location.locationHeadId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role!.name === 'HOST') {
      if (existingEvent.hostId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Prepare update data
    const dataToUpdate: any = {};

    if (status) {
      dataToUpdate.status = status;
    }

    if (updateData.title) dataToUpdate.title = updateData.title;
    if (updateData.description) dataToUpdate.description = updateData.description;
    if (updateData.dateTime) dataToUpdate.dateTime = new Date(updateData.dateTime);
    if (Array.isArray(updateData.dateRanges) && updateData.dateRanges.length > 0) {
      dataToUpdate.dateRanges = updateData.dateRanges;
      if (!updateData.dateTime && updateData.dateRanges[0]?.start) {
        dataToUpdate.dateTime = new Date(updateData.dateRanges[0].start);
      }
    }
    if (updateData.price !== undefined) dataToUpdate.price = parseFloat(updateData.price);
    if (updateData.type) dataToUpdate.type = updateData.type;
    if (updateData.maxParticipants) dataToUpdate.maxParticipants = parseInt(updateData.maxParticipants);
    if (updateData.agenda) dataToUpdate.agenda = updateData.agenda;
    if (updateData.imageUrl !== undefined) dataToUpdate.imageUrl = updateData.imageUrl;
    if (updateData.venue !== undefined) dataToUpdate.venue = updateData.venue || null;
    if (updateData.duration !== undefined) dataToUpdate.duration = updateData.duration || null;
    if (updateData.ageLimit !== undefined) dataToUpdate.ageLimit = updateData.ageLimit ? parseInt(updateData.ageLimit) : null;
    if (updateData.paymentMethod) dataToUpdate.paymentMethod = updateData.paymentMethod;
    
    // Handle array fields
    if (updateData.includes !== undefined) {
      dataToUpdate.includes = Array.isArray(updateData.includes) 
        ? updateData.includes 
        : (typeof updateData.includes === 'string' && updateData.includes ? [updateData.includes] : []);
    }
    
    if (updateData.locationLink !== undefined) {
      dataToUpdate.locationLink = Array.isArray(updateData.locationLink) 
        ? updateData.locationLink 
        : (typeof updateData.locationLink === 'string' && updateData.locationLink ? [updateData.locationLink] : []);
    }

    // If location is being changed, verify the new location
    if (updateData.locationId && updateData.locationId !== existingEvent.locationId) {
      const newLocation = await prisma.location.findUnique({
        where: { id: updateData.locationId },
        include: {
          country: true,
        },
      });

      if (!newLocation) {
        return NextResponse.json(
          { error: 'Location not found' },
          { status: 400 }
        );
      }

      // Role-based validation for new location - USE user.role.name
      if (user.role!.name === 'COUNTRY_HEAD') {
        if (newLocation.country.countryHeadId !== user.id) {
          return NextResponse.json(
            { error: 'You can only move events within your assigned country' },
            { status: 403 }
          );
        }
      } else if (user.role!.name === 'SUBLOCATION_PARTNER') {
        if (newLocation.locationHeadId !== user.id) {
          return NextResponse.json(
            { error: 'You can only move events within your assigned sublocation' },
            { status: 403 }
          );
        }
      }

      dataToUpdate.locationId = updateData.locationId;
    }

    // If host is being changed, verify the new host
    if (updateData.hostId && updateData.hostId !== existingEvent.hostId) {
      const newHost = await prisma.user.findUnique({
        where: { id: updateData.hostId },
        include: {
          role: true,
        },
      });

      if (!newHost || !newHost.role || newHost.role.name !== 'HOST') {
        return NextResponse.json(
          { error: 'Invalid host' },
          { status: 400 }
        );
      }

      dataToUpdate.hostId = updateData.hostId;
    }

    // Update event
    const updatedEvent = await prisma.event.update({
      where: { id: Number(params.id) },
      data: dataToUpdate,
      include: {
        host: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            country: {
              select: {
                name: true,
              },
            },
          },
        },
        bookings: {
          select: {
            id: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: 'Event updated successfully',
      event: updatedEvent,
    });
  } catch (error) {
    console.error('Error updating event:', error);
    return NextResponse.json(
      { error: 'Failed to update event' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/events/[id] - Delete a specific event
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check authentication
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from database - INCLUDE ROLE RELATION
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        role: true,
      },
    });

    if (!user || !user.role || !['ADMIN', 'COUNTRY_HEAD', 'SUBLOCATION_PARTNER', 'HOST'].includes(user.role.name)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get existing event
    const existingEvent = await prisma.event.findUnique({
      where: { id: Number(params.id) },
      include: {
        location: {
          include: {
            country: true,
          },
        },
        bookings: true,
      },
    });

    if (!existingEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Role-based access control - USE user.role.name
    if (user.role!.name === 'COUNTRY_HEAD') {
      if (existingEvent.location.country.countryHeadId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role!.name === 'SUBLOCATION_PARTNER') {
      if (existingEvent.location.locationHeadId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    } else if (user.role!.name === 'HOST') {
      if (existingEvent.hostId !== user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    // Check if event has bookings
    if (existingEvent.bookings.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete event with existing bookings' },
        { status: 400 }
      );
    }

    // Delete event
    await prisma.event.delete({
      where: { id: Number(params.id) },
    });

    return NextResponse.json({
      message: 'Event deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    return NextResponse.json(
      { error: 'Failed to delete event' },
      { status: 500 }
    );
  }
}
