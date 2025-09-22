import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
  // Extract form fields
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const dateTime = formData.get('dateTime') as string;
  const price = formData.get('price') as string;
  const type = formData.get('type') as string;
  const maxParticipants = formData.get('maxParticipants') as string;
  const hostId = formData.get('hostId') as string;
  const countryId = formData.get('countryId') as string;
  const locationId = formData.get('locationId') as string;
  const userId = formData.get('userId') as string;
  const userRole = formData.get('userRole') as string;
  const isPaid = formData.get('isPaid') as string;
  const venue = formData.get('venue') as string;
  const duration = formData.get('duration') as string;
  const ageLimit = formData.get('ageLimit') as string;
    
  // Parse JSON fields
  const agenda = JSON.parse(formData.get('agenda') as string || '[]');
    
  // Get event image
  const imageFile = formData.get('image') as File;

    console.log('🔍 Creating event with upload data:', {
      title,
      type,
      agenda,
      hasImage: !!imageFile,
      isPaid: isPaid === 'true',
      userId,
      userRole
    });

    if (!title || !description || !dateTime || !hostId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, dateTime, hostId, and locationId are required' 
      }, { status: 400 });
    }

    // Role-based validation (skip for ADMIN users)
    if (userRole && userId && userRole !== 'ADMIN') {
      if (userRole === 'COUNTRY_HEAD') {
        const country = await prisma.country.findFirst({
          where: { countryHeadId: userId }
        });
        if (!country || country.id !== countryId) {
          return NextResponse.json({ 
            error: 'You can only create events in your assigned country' 
          }, { status: 403 });
        }
      } else if (userRole === 'SUBLOCATION_PARTNER') {
        const location = await prisma.location.findFirst({
          where: { locationHeadId: userId }
        });
        if (!location || location.id !== locationId) {
          return NextResponse.json({ 
            error: 'You can only create events in your assigned location' 
          }, { status: 403 });
        }
      } else if (userRole === 'HOST') {
        if (hostId !== userId) {
          return NextResponse.json({ 
            error: 'You can only create events for yourself' 
          }, { status: 403 });
        }
      }
    }

    // Determine price based on isPaid flag
    const eventPrice = isPaid === 'true' ? parseFloat(price) || 0 : 0;

    // Create event - explicitly omit id to let database auto-generate
    console.log('Creating event with data:', {
      title,
      description,
      dateTime: new Date(dateTime),
      price: eventPrice,
      type: type || 'WORKSHOP',
      maxParticipants: parseInt(maxParticipants) || 10,
      agenda,
      hostId,
      locationId,
      venue,
      duration,
      ageLimit: ageLimit ? parseInt(ageLimit) : null,
      status: 'ACTIVE',
    });

    // Try to create event with error handling for ID issues
    let event;
    try {
      event = await prisma.event.create({
        data: {
          title,
          description,
          dateTime: new Date(dateTime),
          price: eventPrice,
          type: type || 'WORKSHOP',
          maxParticipants: parseInt(maxParticipants) || 10,
          agenda,
          hostId,
          locationId,
          venue,
          duration,
          ageLimit: ageLimit ? parseInt(ageLimit) : null,
          status: 'ACTIVE',
        },
      });
    } catch (createError) {
      console.error('Event creation failed:', createError);
      
      // If it's an ID constraint issue, try to fix the sequence
      if (createError instanceof Error && createError.message.includes('constraint violation on the fields: (`id`)')) {
        console.log('Attempting to fix sequence issue...');
        
        // Get the current max ID and try to reset the sequence
        const maxEvent = await prisma.event.findFirst({
          orderBy: { id: 'desc' },
          select: { id: true }
        });
        let nextId = 1;
        if (typeof maxEvent?.id === 'number') {
          nextId = maxEvent.id + 1;
        } else if (typeof maxEvent?.id === 'string') {
          nextId = parseInt(maxEvent.id, 10) + 1;
        }
        console.log('Next ID should be:', nextId);
        console.log('Next ID should be:', nextId);
        
        // Try using raw SQL to reset the sequence
        try {
          await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('"Event"', 'id'), ${nextId}, false);`;
          
          // Now try creating the event again
          event = await prisma.event.create({
            data: {
              title,
              description,
              dateTime: new Date(dateTime),
              price: eventPrice,
              type: type || 'WORKSHOP',
              maxParticipants: parseInt(maxParticipants) || 10,
              agenda,
              hostId,
              locationId,
              venue,
              duration,
              ageLimit: ageLimit ? parseInt(ageLimit) : null,
              status: 'ACTIVE',
            },
          });
        } catch (sequenceError) {
          console.error('Sequence fix failed:', sequenceError);
          throw createError; // Re-throw original error
        }
      } else {
        throw createError; // Re-throw if not an ID issue
      }
    }

    // Ensure uploads directory exists
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    let imageUrl = '';

    // Handle image upload
    if (imageFile && imageFile.size > 0) {
      const bytes = await imageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      // Generate unique filename
      const filename = `event_${Date.now()}-${Math.random().toString(36).substring(2)}-${imageFile.name}`;
      const filepath = path.join(uploadsDir, filename);
      
      // Save file
      await writeFile(filepath, buffer);
      
      imageUrl = `/uploads/${filename}`;
      
      // Update event with image URL
      await prisma.event.update({
        where: { id: event.id },
        data: { imageUrl }
      });

      // Create media record for event image
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          eventId: event.id, // event.id is Int
        },
      });
    }

    console.log('✅ Event created with image:', {
      id: event.id,
      title: event.title,
      agenda: event.agenda,
      imageUrl,
      price: event.price,
      isPaid: isPaid === 'true'
    });

    return NextResponse.json({ 
      message: 'Event created successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        imageUrl,
      }
    });
  } catch (error) {
    console.error('Error creating event with upload:', error);
    console.error('Full error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    return NextResponse.json({ 
      error: 'Failed to create event',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();
    
  // Extract form fields
  const id = formData.get('id') as string;
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const dateTime = formData.get('dateTime') as string;
  const price = formData.get('price') as string;
  const type = formData.get('type') as string;
  const maxParticipants = formData.get('maxParticipants') as string;
  const hostId = formData.get('hostId') as string;
  const countryId = formData.get('countryId') as string;
  const locationId = formData.get('locationId') as string;
  const isPaid = formData.get('isPaid') as string;
  const venue = formData.get('venue') as string;
  const duration = formData.get('duration') as string;
  const ageLimit = formData.get('ageLimit') as string;
    
  // Parse JSON fields
  const agenda = JSON.parse(formData.get('agenda') as string || '[]');
    
  // Get event image
  const imageFile = formData.get('image') as File;

    console.log('🔍 Updating event with upload data:', {
      id,
      title,
      type,
      agenda,
      hasImage: !!imageFile,
      isPaid: isPaid === 'true'
    });

    if (!id || !title || !description || !dateTime || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'ID, title, description, dateTime, hostId, countryId, and locationId are required' 
      }, { status: 400 });
    }

    // Determine price based on isPaid flag
    const eventPrice = isPaid === 'true' ? parseFloat(price) || 0 : 0;

    // Update event (using int ID)
    const event = await prisma.event.update({
      where: { id: parseInt(id, 10) },
      data: {
        title,
        description,
        dateTime: new Date(dateTime),
        price: eventPrice,
        type: type || 'WORKSHOP',
        maxParticipants: parseInt(maxParticipants) || 10,
        agenda,
        hostId,
        locationId,
        venue,
        duration,
        ageLimit: ageLimit ? parseInt(ageLimit) : null,
      },
    });

    // Ensure uploads directory exists
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    let imageUrl = '';

    // Handle new image upload if provided
    if (imageFile && imageFile.size > 0) {
      const bytes = await imageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      // Generate unique filename
      const filename = `event_${Date.now()}-${Math.random().toString(36).substring(2)}-${imageFile.name}`;
      const filepath = path.join(uploadsDir, filename);
      
      // Save file
      await writeFile(filepath, buffer);
      
      imageUrl = `/uploads/${filename}`;
      
      // Update event with new image URL
      await prisma.event.update({
        where: { id: parseInt(id, 10) },
        data: { imageUrl }
      });

      // Delete old event media records and create new one
      await prisma.media.deleteMany({
        where: { 
          eventId: parseInt(id, 10), // eventId is Int? in Media
          type: 'IMAGE'
        }
      });
      // Create new media record for event image
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          eventId: parseInt(id, 10), // eventId is Int? in Media
        },
      });
    }

    console.log('✅ Event updated with image:', {
      id: event.id,
      title: event.title,
      agenda: event.agenda,
      newImageUrl: imageUrl,
      price: event.price,
      isPaid: isPaid === 'true'
    });

    return NextResponse.json({ 
      message: 'Event updated successfully', 
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        price: event.price,
        newImageUrl: imageUrl,
      }
    });
  } catch (error) {
    console.error('Error updating event with upload:', error);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}
