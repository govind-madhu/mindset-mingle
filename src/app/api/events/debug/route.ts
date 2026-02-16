import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Test 1: Check current max ID in Event table
    const maxEvent = await prisma.event.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true, title: true }
    });
    
    console.log('Max event ID:', maxEvent);
    
    // Test 2: Try a simple event creation
    const testEvent = await prisma.event.create({
      data: {
        title: 'Test Event ' + Date.now(),
        description: 'Test description',
        dateTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
        price: 0,
        type: 'WORKSHOP',
        maxParticipants: 10,
        agenda: ['Test agenda item'],
        hostId: 'cmdkgnhaz0027wcmskhli57u2', // Using the hostId from your request
        locationId: 'cmezp614z0001le098zf04gyc', // Using the locationId from your request
        status: 'ACTIVE',
      },
    });
    
    console.log('Test event created:', testEvent);
    
    return NextResponse.json({
      success: true,
      maxEventId: maxEvent?.id,
      testEvent: {
        id: testEvent.id,
        title: testEvent.title
      }
    });
    
  } catch (error) {
    console.error('Debug test failed:', error);
    return NextResponse.json({
      error: 'Debug test failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
}
