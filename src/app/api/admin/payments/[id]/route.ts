import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getApiUser } from "@/lib/apiAuth";
import { getRazorpayClient } from "@/lib/paymentGateway";

export const dynamic = "force-dynamic";

type AllowedPaymentStatus = "PENDING" | "PAID" | "REFUNDED";

async function resolveRequester(request: Request) {
  const authUser = await getApiUser(request);
  if (authUser) return authUser;

  const headerUserId = request.headers.get("x-user-id");
  const headerRole = request.headers.get("x-user-role");

  if (!headerUserId || !headerRole) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: headerUserId },
    include: { role: { select: { name: true } } },
  });

  if (!dbUser) return null;

  return {
    userId: dbUser.id,
    role: dbUser.role?.name || headerRole,
    locationCountryId: dbUser.locationCountryId || undefined,
    locationIds: dbUser.locationIds || undefined,
  };
}

function normalizeRequestedStatus(status: unknown): AllowedPaymentStatus | null {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "PENDING" || normalized === "PAID" || normalized === "REFUNDED") {
    return normalized;
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const requester = await resolveRequester(request);
    if (!requester?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const requestedStatus = normalizeRequestedStatus((await request.json()).status);
    if (!requestedStatus) {
      return NextResponse.json({ error: "Invalid payment status" }, { status: 400 });
    }

    const existingPayment = await prisma.payment.findUnique({
      where: { id: params.id },
      include: {
        booking: {
          include: {
            experience: {
              select: {
                hostId: true,
                countryId: true,
                locationId: true,
              },
            },
            event: {
              select: {
                hostId: true,
                location: {
                  select: { countryId: true, id: true },
                },
              },
            },
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!existingPayment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const userRole = requester.role;
    const userCountryId = requester.locationCountryId;
    const userLocationIds = requester.locationIds || [];

    if (userRole === "HOST") {
      return NextResponse.json(
        { error: "Hosts are not authorized to process payment updates" },
        { status: 403 }
      );
    }

    if (userRole === "SUBLOCATION_PARTNER") {
      const booking = existingPayment.booking;
      const isInLocation =
        (booking.experience && userLocationIds.includes(booking.experience.locationId)) ||
        (booking.event && userLocationIds.includes(booking.event.location.id));

      if (!isInLocation) {
        return NextResponse.json(
          { error: "You do not have permission to process this payment" },
          { status: 403 }
        );
      }
    } else if (userRole === "COUNTRY_HEAD") {
      const booking = existingPayment.booking;
      const isInCountry =
        (booking.experience && booking.experience.countryId === userCountryId) ||
        (booking.event && booking.event.location.countryId === userCountryId);

      if (!isInCountry) {
        return NextResponse.json(
          { error: "You do not have permission to process this payment" },
          { status: 403 }
        );
      }
    } else if (!["ADMIN", "SUPER_ADMIN"].includes(userRole)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    let manualActionRequired = false;

    if (requestedStatus === "REFUNDED") {
      const method = String(existingPayment.paymentMethod || "").toLowerCase();
      const amountToRefund = Number(existingPayment.amount || 0);
      const externalOrderId = existingPayment.razorpayOrderId || existingPayment.booking?.razorpayOrderId;

      if (!Number.isFinite(amountToRefund) || amountToRefund <= 0) {
        return NextResponse.json({ error: "Invalid refund amount" }, { status: 400 });
      }

      if (method.includes("razorpay")) {
        if (!existingPayment.razorpayPaymentId) {
          return NextResponse.json(
            { error: "Missing Razorpay payment id for refund" },
            { status: 400 }
          );
        }

        const { client: razorpay } = getRazorpayClient();
        await razorpay.payments.refund(existingPayment.razorpayPaymentId, {
          amount: Math.round(amountToRefund * 100),
        });
      } else if (method.includes("hdfc")) {
        if (!externalOrderId) {
          return NextResponse.json(
            { error: "Missing HDFC order id for refund" },
            { status: 400 }
          );
        }

        manualActionRequired = true;
        console.log(
          "[HDFC Refund] Marking local payment as refunded after manual gateway action:",
          externalOrderId
        );
      }
    }

    const bookingStatus =
      requestedStatus === "REFUNDED"
        ? "CANCELLED"
        : requestedStatus === "PAID"
        ? "CONFIRMED"
        : existingPayment.booking?.status || "PENDING";

    const updatedPayment = await prisma.payment.update({
      where: { id: params.id },
      data: {
        status: requestedStatus,
        refunded: requestedStatus === "REFUNDED",
      },
      include: {
        booking: {
          include: {
            experience: {
              select: {
                id: true,
                title: true,
              },
            },
            event: {
              select: {
                id: true,
                title: true,
              },
            },
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (existingPayment.booking?.id && bookingStatus !== existingPayment.booking.status) {
      await prisma.booking.update({
        where: { id: existingPayment.booking.id },
        data: { status: bookingStatus as any },
      });
    }

    return NextResponse.json({
      ...updatedPayment,
      manualActionRequired,
      note:
        requestedStatus === "REFUNDED" && manualActionRequired
          ? "HDFC refunds should be completed in the gateway dashboard. This update records the local refund state."
          : null,
    });
  } catch (error) {
    console.error("Error updating payment status:", error);
    return NextResponse.json(
      { error: "Failed to update payment status" },
      { status: 500 }
    );
  }
}
