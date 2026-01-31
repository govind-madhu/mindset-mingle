import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
export const dynamic = "force-dynamic";

const prisma = new PrismaClient();

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get('email');

        if (!email) {
            return NextResponse.json({ message: 'Email required' }, { status: 400 });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        return NextResponse.json({ exists: !!existingUser });
    } catch (error) {
        console.error('Check email error:', error);
        return NextResponse.json({ message: 'Error checking email' }, { status: 500 });
    }
}
