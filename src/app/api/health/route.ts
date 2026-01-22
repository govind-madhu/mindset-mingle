import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Check essential environment variables
    const envCheck = {
      NEXTAUTH_SECRET: !!process.env.NEXTAUTH_SECRET,
      NEXTAUTH_URL: !!process.env.NEXTAUTH_URL,
      GOOGLE_CLIENT_ID: !!process.env.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: !!process.env.GOOGLE_CLIENT_SECRET,
      DATABASE_URL: !!process.env.NETLIFY_DATABASE_URL_UNPOOLED,
      NODE_ENV: process.env.NODE_ENV,
    };

    // Test database connection
    let dbConnected = false;
    try {
      const { default: prisma } = await import('@/lib/prisma');
      await prisma.$connect();
      dbConnected = true;
      await prisma.$disconnect();
    } catch (error) {
      console.error('[health] Database connection failed:', error);
    }

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: envCheck,
      database: dbConnected,
    });
  } catch (error) {
    console.error('[health] Health check failed:', error);
    return NextResponse.json(
      { 
        status: 'error', 
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}