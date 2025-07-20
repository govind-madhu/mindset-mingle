import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import fs from 'fs/promises';

const prisma = new PrismaClient();

export async function GET() {
  return NextResponse.json({ message: 'Experience upload endpoint is working!' });
}

export async function POST(request: Request) {
  try {
    // Parse multipart form data
    const formData = await request.formData();
    const title = formData.get('title');
    const description = formData.get('description');
    const shortDescription = formData.get('shortDescription');
    const price = formData.get('price');
    const category = formData.get('category');
    const language = formData.get('language');
    const duration = formData.get('duration');
    const maxParticipants = formData.get('maxParticipants');
    const requirements = formData.get('requirements');
    const includes = formData.get('includes');
    const hostId = formData.get('hostId');
    const countryId = formData.get('countryId');
    const locationId = formData.get('locationId');
    const file = formData.get('image');
    
    console.log('🔍 Upload API - Received form data:', {
      title,
      requirements: requirements,
      includes: includes
    });
    
    if (!title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'Title, description, price, hostId, countryId, and locationId are required' 
      }, { status: 400 });
    }

    // Create experience
    const experience = await prisma.experience.create({
      data: {
        title: String(title),
        description: String(description),
        shortDescription: String(shortDescription || description).substring(0, 100),
        price: parseFloat(String(price)),
        category: String(category || 'General'),
        language: String(language || 'English'),
        duration: String(duration || '2 hours'),
        maxParticipants: parseInt(String(maxParticipants || '10')),
        requirements: requirements ? JSON.parse(String(requirements)) : [],
        includes: includes ? JSON.parse(String(includes)) : [],
        hostId: String(hostId),
        countryId: String(countryId),
        locationId: String(locationId),
      },
    });

    console.log('✅ Upload API - Experience created:', {
      id: experience.id,
      title: experience.title,
      requirements: experience.requirements,
      includes: experience.includes
    });

    let imageUrl = null;
    
    // Save image to uploads folder if provided
    if (file && (file as File).size > 0) {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });
      const ext = (file as File).name.split('.').pop();
      const fileName = `exp_${experience.id}.${ext}`;
      const filePath = path.join(uploadsDir, fileName);
      const buffer = Buffer.from(await (file as File).arrayBuffer());
      await fs.writeFile(filePath, buffer);
      imageUrl = `/uploads/${fileName}`;
    }

    // Save media record if image was uploaded
    if (imageUrl) {
      await prisma.media.create({
        data: {
          url: imageUrl,
          type: 'IMAGE',
          experienceId: experience.id,
        },
      });
    }

    return NextResponse.json({ 
      message: 'Experience created successfully', 
      experienceId: experience.id,
      imageUrl 
    });
  } catch (error) {
    console.error('Error uploading experience:', error);
    return NextResponse.json({ error: 'Failed to create experience' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const formData = await request.formData();
    const id = formData.get('id');
    const title = formData.get('title');
    const description = formData.get('description');
    const shortDescription = formData.get('shortDescription');
    const price = formData.get('price');
    const category = formData.get('category');
    const language = formData.get('language');
    const duration = formData.get('duration');
    const maxParticipants = formData.get('maxParticipants');
    const requirements = formData.get('requirements');
    const includes = formData.get('includes');
    const hostId = formData.get('hostId');
    const countryId = formData.get('countryId');
    const locationId = formData.get('locationId');
    const file = formData.get('image');
    
    if (!id || !title || !description || !price || !hostId || !countryId || !locationId) {
      return NextResponse.json({ 
        error: 'ID, title, description, price, hostId, countryId, and locationId are required' 
      }, { status: 400 });
    }

    // Update experience
    const experience = await prisma.experience.update({
      where: { id: String(id) },
      data: {
        title: String(title),
        description: String(description),
        shortDescription: String(shortDescription || description).substring(0, 100),
        price: parseFloat(String(price)),
        category: String(category || 'General'),
        language: String(language || 'English'),
        duration: String(duration || '2 hours'),
        maxParticipants: parseInt(String(maxParticipants || '10')),
        requirements: requirements ? JSON.parse(String(requirements)) : [],
        includes: includes ? JSON.parse(String(includes)) : [],
        hostId: String(hostId),
        countryId: String(countryId),
        locationId: String(locationId),
      },
    });

    let imageUrl = null;
    
    // Save image to uploads folder if provided
    if (file && (file as File).size > 0) {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });
      const ext = (file as File).name.split('.').pop();
      const fileName = `exp_${experience.id}.${ext}`;
      const filePath = path.join(uploadsDir, fileName);
      const buffer = Buffer.from(await (file as File).arrayBuffer());
      await fs.writeFile(filePath, buffer);
      imageUrl = `/uploads/${fileName}`;
    }

    // Update or create media record if image was uploaded
    if (imageUrl) {
      const existingMedia = await prisma.media.findFirst({ 
        where: { experienceId: String(id) } 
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
            experienceId: String(id) 
          },
        });
      }
    }

    return NextResponse.json({ 
      message: 'Experience updated successfully', 
      experienceId: experience.id,
      imageUrl 
    });
  } catch (error) {
    console.error('Error updating experience:', error);
    return NextResponse.json({ error: 'Failed to update experience' }, { status: 500 });
  }
} 