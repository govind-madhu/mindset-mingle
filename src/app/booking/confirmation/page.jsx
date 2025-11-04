import React from 'react';
import prisma from '@/lib/prisma';
import Razorpay from 'razorpay';
import ConfirmationActions from '@/components/ConfirmationActions';

const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_test_RWmBtv1p2arUIw";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "wBb61X44SeWPNqmGu3iAv2uC";
const razorpay = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });

export default async function ConfirmationPage({ searchParams }) {
  const bookingId = searchParams?.bookingId || null;
  const orderId = searchParams?.orderId || null;

  let booking = null;
  try {
    if (bookingId) {
      booking = await prisma.booking.findUnique({
        where: { id: String(bookingId) },
        include: { payment: true, experience: true, package: true, user: true },
      });
    } else if (orderId) {
      // try to fetch razorpay order and read receipt which we used to store booking id
      try {
        const rOrder = await razorpay.orders.fetch(orderId);
        const receipt = rOrder?.receipt;
        if (receipt) {
          booking = await prisma.booking.findUnique({
            where: { id: String(receipt) },
            include: { payment: true, experience: true, package: true, user: true },
          });
        }
      } catch (e) {
        console.error('Failed to fetch razorpay order or associated booking', e);
      }
    }
  } catch (e) {
    console.error('Error loading booking', e);
  }

  if (!booking) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white rounded-lg p-6 shadow">
          <h2 className="text-xl font-semibold mb-3">Booking not found</h2>
          <p className="text-sm text-gray-600">We couldn't find a booking for the provided identifier. If you just completed a payment, please wait a minute and refresh this page. If the issue persists, contact support.</p>
        </div>
      </main>
    );
  }

  const payment = booking.payment || null;

  return (
    <main className="min-h-screen flex items-start justify-center p-6 bg-gray-50">
      <div className="max-w-3xl w-full bg-white rounded-lg p-6 shadow">
        <h1 className="text-2xl font-bold mb-2">Booking Confirmation</h1>
        <p className="text-sm text-gray-600 mb-4">Booking ID: <span className="font-mono">{booking.id}</span></p>
        {booking.razorpayOrderId && (
          <p className="text-sm text-gray-600 mb-4">Razorpay Order: <span className="font-mono">{booking.razorpayOrderId}</span></p>
        )}
  <ConfirmationActions bookingId={booking.id} payment={payment} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="font-semibold">Experience</h3>
            <p>{booking.experience?.title || booking.experienceId || '—'}</p>

            <h3 className="font-semibold mt-4">Package</h3>
            <p>{booking.package?.name || booking.packageId || '—'}</p>

            <h3 className="font-semibold mt-4">Participants</h3>
            <p>{booking.participants}</p>
          </div>

          <div>
            <h3 className="font-semibold">Date</h3>
            <p>{booking.date ? new Date(booking.date).toLocaleString() : '—'}</p>

            <h3 className="font-semibold mt-4">Total Price</h3>
            <p>{booking.totalPrice ? `₹${booking.totalPrice}` : '—'}</p>

            <h3 className="font-semibold mt-4">Status</h3>
            <p className="capitalize">{booking.status}</p>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="font-semibold">Payment</h3>
          {payment ? (
            <div className="mt-2">
              <p>Amount: ₹{payment.amount}</p>
              <p>Status: {payment.status}</p>
              <p>Method: {payment.paymentMethod}</p>
              <p>Created: {payment.createdAt ? new Date(payment.createdAt).toLocaleString() : '—'}</p>
              {payment.razorpayOrderId && (
                <p className="text-sm text-gray-700">Razorpay Order ID: <span className="font-mono">{payment.razorpayOrderId}</span></p>
              )}
              {payment.razorpayPaymentId && (
                <p className="text-sm text-gray-700">Razorpay Payment ID: <span className="font-mono">{payment.razorpayPaymentId}</span></p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-600">No payment record found yet.</p>
          )}
        </div>

        <div className="mt-6">
          <h3 className="font-semibold">Booked By</h3>
          <p>{booking.user ? `${booking.user.firstName} ${booking.user.lastName}` : '—'}</p>
          <p className="text-sm text-gray-600">{booking.user?.email || ''}</p>
        </div>
      </div>
    </main>
  );
}
