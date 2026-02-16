import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";


const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    console.log('Testing database connection...');
    
    // Test 1: Simple count of all events
    const totalEvents = await prisma.event.count();
    console.log(`Total events in database: ${totalEvents}`);
    
    // Test 2: Get first few events without any filters
    const allEvents = await prisma.event.findMany({
      take: 5,
      select: {
        id: true,
        title: true,
        dateTime: true,
        status: true,
        locationId: true,
        hostId: true
      }
    });
    console.log('Sample events:', allEvents);
    
    // Test 3: Check for upcoming events with simple filter
    const now = new Date();
    const upcomingEvents = await prisma.event.findMany({
      where: {
        dateTime: {
          gte: now
        }
      },
      take: 5,
      select: {
        id: true,
        title: true,
        dateTime: true,
        status: true
      }
    });
    console.log('Upcoming events:', upcomingEvents);
    
    // Test 4: Check for active events
    const activeEvents = await prisma.event.findMany({
      where: {
        status: 'ACTIVE'
      },
      take: 5,
      select: {
        id: true,
        title: true,
        dateTime: true,
        status: true
      }
    });
    console.log('Active events:', activeEvents);
    
    return NextResponse.json({
      success: true,
      totalEvents,
      sampleEvents: allEvents,
      upcomingEvents,
      activeEvents,
      currentTime: now.toISOString()
    });
    
  } catch (error) {
    console.error('Database test failed:', error);
    return NextResponse.json(
      { 
        error: 'Database test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
