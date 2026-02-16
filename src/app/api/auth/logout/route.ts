// app/api/auth/logout/route.ts
import { NextResponse } from 'next/server';
export const dynamic = "force-dynamic";


export async function POST(request: Request) {
  try {
    const response = NextResponse.json({
      message: 'Logged out successfully'
    });

    // Clear both cookies by setting them to expire in the past
    response.headers.append(
      'Set-Cookie',
      'auth-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict'
    );

    response.headers.append(
      'Set-Cookie',
      'user=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure; SameSite=Strict'
    );

    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}