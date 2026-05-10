// src/app/api/account/profile/route.ts
import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { cookies } from 'next/headers';
import { getServerSession } from "next-auth/next";
import { authOptions } from '@/lib/auth';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET() {
  try {
    // First, try to get user from NextAuth session
    const session = await getServerSession(authOptions);
    let userId = null;

    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      // Fallback to legacy cookie authentication
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (!userCookie) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }

      try {
        const user = JSON.parse(decodeURIComponent(userCookie.value));
        userId = user.id;
      } catch {
        return NextResponse.json({ error: 'Invalid user cookie' }, { status: 400 });
      }
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        address: true,
        bio: true,
        profilePicture: true,
        role: {
          select: {
            name: true,
          },
        },
        commissionPercentage: true,
        partner: {
          select: {
            businessName: true,
            gstNumber: true,
            website: true,
            approvalStatus: true,
            experienceBackground: true,
            description: true,
            category: true,
            maxParticipants: true,
            pricing: true,
            locationName: true,
            address: true,
            city: true,
            country: true,
            availability: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    // First, try to get user from NextAuth session
    const session = await getServerSession(authOptions);
    let userId = null;

    if (session?.user?.id) {
      userId = session.user.id;
    } else {
      // Fallback to legacy cookie authentication
      const cookieStore = cookies();
      const userCookie = cookieStore.get('user');
      if (!userCookie) {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
      }

      try {
        const user = JSON.parse(decodeURIComponent(userCookie.value));
        userId = user.id;
      } catch {
        return NextResponse.json({ error: 'Invalid user cookie' }, { status: 400 });
      }
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const body = await request.json();
    // Extract extended partner fields from body
    const {
      firstName, lastName, email, phone, address, bio, profilePicture,
      businessName, gstNumber, website,
      experienceBackground, description, category, maxParticipants, pricing,
      locationName, locationAddress, city, country, availability
    } = body;

    const dataToUpdate: any = {
      firstName,
      lastName,
      email,
      phone,
      address,
      bio,
      profilePicture,
    };

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: { select: { name: true } },
        partner: { select: { id: true } },
      },
    });

    const canUpdatePartner = !!existing?.partner || existing?.role?.name === 'HOST';
    const hasMeaningfulPartnerUpdates = [
      businessName,
      gstNumber,
      website,
      experienceBackground,
      description,
      category,
      pricing,
      locationName,
      locationAddress,
      city,
      country,
      availability,
    ].some((v) => typeof v === 'string' && v.trim().length > 0) || (typeof maxParticipants === 'number' ? maxParticipants > 0 : !!maxParticipants);

    if (canUpdatePartner && hasMeaningfulPartnerUpdates) {
      dataToUpdate.partner = {
        upsert: {
          create: {
            businessName: businessName || undefined,
            gstNumber: gstNumber || undefined,
            website: website || undefined,
            experienceBackground: experienceBackground || undefined,
            description: description || undefined,
            category: category || undefined,
            maxParticipants: maxParticipants ? parseInt(maxParticipants) : undefined,
            pricing: pricing || undefined,
            locationName: locationName || undefined,
            address: locationAddress || undefined,
            city: city || undefined,
            country: country || undefined,
            availability: availability || undefined,
          },
          update: {
            businessName: businessName || undefined,
            gstNumber: gstNumber || undefined,
            website: website || undefined,
            experienceBackground: experienceBackground || undefined,
            description: description || undefined,
            category: category || undefined,
            maxParticipants: maxParticipants ? parseInt(maxParticipants) : undefined,
            pricing: pricing || undefined,
            locationName: locationName || undefined,
            address: locationAddress || undefined,
            city: city || undefined,
            country: country || undefined,
            availability: availability || undefined,
          }
        }
      };
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        address: true,
        bio: true,
        profilePicture: true,
        role: {
          select: {
            name: true,
          },
        },
        commissionPercentage: true,
        partner: {
          select: {
            businessName: true,
            gstNumber: true,
            website: true,
            approvalStatus: true,
            experienceBackground: true,
            description: true,
            category: true,
            maxParticipants: true,
            pricing: true,
            locationName: true,
            address: true,
            city: true,
            country: true,
            availability: true,
          },
        },
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}