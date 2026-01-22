import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { withAuth } from "next-auth/middleware";

// This function can be marked `async` if using `await` inside
export default withAuth(
  function middleware(req) {
    // Add any additional middleware logic here if needed
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow access to auth pages regardless of authentication status
        if (req.nextUrl.pathname.startsWith('/auth')) {
          return true;
        }
        
        // For API routes, allow all for now (you can add more specific logic)
        if (req.nextUrl.pathname.startsWith('/api')) {
          return true;
        }
        
        // For admin pages, check if user has admin role
        if (req.nextUrl.pathname.startsWith('/admin')) {
          return token?.role === 'ADMIN' || token?.role === 'COUNTRY_HEAD' || token?.role === 'SUBLOCATION_PARTNER';
        }
        
        // Allow all other routes
        return true;
      },
    },
  }
);

export const config = {
  matcher: [
    '/admin/:path*',
    '/auth/:path*',
    '/api/:path*',
  ],
}; 