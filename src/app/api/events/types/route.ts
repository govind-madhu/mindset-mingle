import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

export const dynamic = 'force-dynamic';

const prisma = new PrismaClient();

/**
 * Public distinct event type labels (splits comma-separated values).
 * Used by /events filter pills so only types that exist in the catalog appear.
 */
export async function GET() {
  try {
    const rows = await prisma.event.findMany({
      where: { status: 'ACTIVE' },
      select: { type: true },
    });

    const displayByLower = new Map<string, string>();
    for (const row of rows) {
      const raw = row.type;
      if (!raw || !String(raw).trim()) continue;
      String(raw)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((token) => {
          const key = token.toLowerCase();
          if (!displayByLower.has(key)) displayByLower.set(key, token);
        });
    }

    const types = Array.from(displayByLower.values()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' })
    );

    return NextResponse.json({ types });
  } catch (e) {
    console.error('GET /api/events/types:', e);
    return NextResponse.json({ types: [], error: 'Failed to load types' }, { status: 500 });
  }
}
