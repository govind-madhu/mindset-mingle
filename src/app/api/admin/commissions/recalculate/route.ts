import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getApiUser } from "@/lib/apiAuth";
import { calculateAndDistributeCommissions } from "@/lib/commissionCalculation";

export const dynamic = "force-dynamic";

async function resolveAdminRequester(request: Request) {
  const authUser = await getApiUser(request);
  if (authUser?.role && ["ADMIN", "SUPER_ADMIN"].includes(authUser.role)) {
    return authUser;
  }

  const headerUserId = request.headers.get("x-user-id");
  const headerRole = request.headers.get("x-user-role");

  if (!headerUserId || !headerRole || !["ADMIN", "SUPER_ADMIN"].includes(headerRole)) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: headerUserId },
    select: {
      id: true,
      role: { select: { name: true } },
      locationCountryId: true,
      locationIds: true,
    },
  });

  if (!dbUser || !dbUser.role?.name || !["ADMIN", "SUPER_ADMIN"].includes(dbUser.role.name)) {
    return null;
  }

  return {
    userId: dbUser.id,
    role: dbUser.role.name,
    locationCountryId: dbUser.locationCountryId || undefined,
    locationIds: dbUser.locationIds || undefined,
  };
}

/**
 * Admin utility endpoint:
 * Backfills commission rows for CONFIRMED bookings that have no Commission records yet.
 *
 * Optional query params:
 * - limit: number (default 200, max 2000)
 * - bookingId: string (process only one booking)
 */
export async function POST(req: NextRequest) {
  try {
    const authUser = await resolveAdminRequester(req);
    const requesterRole = authUser?.role;

    if (requesterRole !== "ADMIN" && requesterRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const bookingId = searchParams.get("bookingId");
    const limitRaw = Number(searchParams.get("limit") || 200);
    const limit = Math.max(1, Math.min(2000, Number.isFinite(limitRaw) ? limitRaw : 200));

    const bookings = bookingId
      ? await prisma.booking.findMany({
          where: { id: bookingId },
          select: {
            id: true,
            status: true,
            totalPrice: true,
            experience: { select: { hostId: true } },
            event: { select: { hostId: true } },
            commission: { select: { id: true } },
          },
        })
      : await prisma.booking.findMany({
          where: {
            status: "CONFIRMED",
            totalPrice: { gt: 0 },
            commission: { none: {} },
          },
          orderBy: { createdAt: "desc" },
          take: limit,
          select: {
            id: true,
            totalPrice: true,
            experience: { select: { hostId: true } },
            event: { select: { hostId: true } },
          },
        });

    let processed = 0;
    let skipped = 0;
    const errors: Array<{ bookingId: string; message: string }> = [];

    for (const b of bookings) {
      const hostId = b.experience?.hostId || b.event?.hostId || null;
      const totalAmount = Number(b.totalPrice || 0);

      if (!hostId || !Number.isFinite(totalAmount) || totalAmount <= 0) {
        skipped++;
        continue;
      }

      try {
        await calculateAndDistributeCommissions(b.id, totalAmount, hostId);
        processed++;
      } catch (e: any) {
        errors.push({ bookingId: b.id, message: e?.message || "Unknown error" });
      }
    }

    return NextResponse.json({
      ok: true,
      processed,
      skipped,
      attempted: bookings.length,
      errors,
      note:
        "If processed remains 0, check bookings have a host, totalPrice > 0, and an ADMIN user exists when the upline pot is > 0. Host share uses Host.commissionPercentage as % of gross booking.",
    });
  } catch (e: any) {
    console.error("Commission backfill error:", e);
    return NextResponse.json({ error: "Failed to backfill commissions" }, { status: 500 });
  }
}

