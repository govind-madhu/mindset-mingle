import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const countries = await prisma.country.findMany({
      select: {
        id: true,
        name: true,
        imageUrl: true,
        flagUrl: true,
        tagline: true,
        code: true, 
        description: true,
        _count: {
          select: {
            experiences: true,
          },
        },
      },
      orderBy: {
        experiences: {
          _count: 'desc',
        },
      },
      take: 12,
    });

    const formattedCountries = countries.map(country => ({
      id: country.id,
      name: country.name,
      imageUrl: country.imageUrl, 
      flagUrl: country.flagUrl,
      tagline: country.tagline,
      code: country.code, 
      description: country.description,
      experienceCount: country._count.experiences,
    }));

    return NextResponse.json(formattedCountries);
  } catch (error) {
    console.error('Error fetching countries:', error);
    return NextResponse.json(
      { error: 'Failed to fetch countries' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, imageUrl, code, countryHead } = body;
    if (!name || typeof name !== 'string' || name.length < 2) {
      return NextResponse.json({ error: 'Country name is required and must be at least 2 characters.' }, { status: 400 });
    }
    if (!code || typeof code !== 'string' || code.length < 2) {
      return NextResponse.json({ error: 'Country code is required and must be at least 2 characters.' }, { status: 400 });
    }
    if (!countryHead) {
      return NextResponse.json({ error: 'Country head is required.' }, { status: 400 });
    }
    const country = await prisma.country.create({
      data: {
        name,
        imageUrl: imageUrl || null,
        code,
        countryHead,
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        code: true,
        countryHead: true,
      },
    });
    return NextResponse.json(country, { status: 201 });
  } catch (error) {
    console.error('Error creating country:', error);
    return NextResponse.json({ error: 'Failed to create country' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, name, imageUrl, code } = body;
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Country id is required.' }, { status: 400 });
    }
    if (!name || typeof name !== 'string' || name.length < 2) {
      return NextResponse.json({ error: 'Country name is required and must be at least 2 characters.' }, { status: 400 });
    }
    if (!code || typeof code !== 'string' || code.length < 2) {
      return NextResponse.json({ error: 'Country code is required and must be at least 2 characters.' }, { status: 400 });
    }
    const country = await prisma.country.update({
      where: { id },
      data: {
        name,
        imageUrl: imageUrl || null,
        code,
      },
      select: {
        id: true,
        name: true,
        imageUrl: true,
        code: true,
      },
    });
    return NextResponse.json(country);
  } catch (error) {
    console.error('Error updating country:', error);
    return NextResponse.json({ error: 'Failed to update country' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    const { id } = body;
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Country id is required.' }, { status: 400 });
    }
    await prisma.country.delete({ where: { id } });
    return NextResponse.json({ message: 'Country deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting country:', error);
    return NextResponse.json({ error: 'Failed to delete country' }, { status: 500 });
  }
}