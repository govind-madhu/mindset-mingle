import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Simplified middleware - let page components handle auth
export async function middleware(req: NextRequest) {
  // Just allow all requests through
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/auth/:path*',
  ],
}; 