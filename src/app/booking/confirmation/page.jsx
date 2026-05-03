import React from 'react';
import prisma from '@/lib/prisma';
import Razorpay from 'razorpay';
import ConfirmationActions from '@/components/ConfirmationActions';
import BookingConfirmationClient from './BookingConfirmationClient';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import {
  CheckCircle2,
  MapPin,
  Calendar,
  Clock,
  Users,
  CreditCard,
  Receipt,
  Fingerprint,
  User,
  Mail,
  FileText,
  XCircle
} from 'lucide-react';

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const razorpay = KEY_ID && KEY_SECRET ? new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET }) : null;

function getConfirmationState(booking, payment, paymentResult) {
  const normalizedPaymentStatus = String(payment?.status || '').toUpperCase();
  const normalizedBookingStatus = String(booking?.status || '').toUpperCase();

  if (
    paymentResult === 'cancelled' ||
    normalizedPaymentStatus === 'CANCELLED' ||
    normalizedPaymentStatus === 'FAILED' ||
    normalizedBookingStatus === 'CANCELLED'
  ) {
    return {
      title: 'Payment Cancelled',
      description: 'Your payment was not completed and this booking was cancelled.',
      tone: 'cancelled',
    };
  }

  if (normalizedPaymentStatus === 'PAID_ADVANCE') {
    return {
      title: 'Advance Payment Received!',
      description: 'Your booking is confirmed. You have paid the advance amount — the remaining balance is due before the event.',
      tone: 'advance',
    };
  }

  if (paymentResult === 'success' || booking?.status === 'CONFIRMED' || normalizedPaymentStatus === 'PAID') {
    return {
      title: 'Booking Confirmed!',
      description: 'Your experience has been successfully booked. An email confirmation is on its way.',
      tone: 'success',
    };
  }

  return {
    title: 'Booking Pending',
    description: 'Your booking was created, but the payment is still pending.',
    tone: 'pending',
  };
}

export default async function ConfirmationPage({ searchParams }) {
  const bookingId = searchParams?.bookingId || null;
  const orderId = searchParams?.orderId || null;
  const paymentResult = searchParams?.paymentResult || null;

  console.log('[confirmation] Looking for booking with:', { bookingId, orderId });

  let booking = null;
  let errorDetails = null;

  try {
    if (bookingId) {
      booking = await prisma.booking.findUnique({
        where: { id: String(bookingId) },
        include: { payment: true, experience: true, event: true, package: true, user: true },
      });
    } else if (orderId) {
      try {
        // Look up booking directly by the gateway order ID stored in razorpayOrderId
        booking = await prisma.booking.findFirst({
          where: { razorpayOrderId: String(orderId) },
          include: { payment: true, experience: true, event: true, package: true, user: true },
        });
        // Fallback: try Razorpay receipt lookup if configured and DB lookup missed
        if (!booking && razorpay) {
          const rOrder = await razorpay.orders.fetch(orderId);
          const receipt = rOrder?.receipt;
          if (receipt) {
            booking = await prisma.booking.findUnique({
              where: { id: String(receipt) },
              include: { payment: true, experience: true, event: true, package: true, user: true },
            });
          }
        }
      } catch (e) {
        errorDetails = `Failed to fetch order: ${e?.message || e?.toString() || 'unknown error'}`;
      }
    } else {
      errorDetails = 'No bookingId or orderId provided in URL parameters';
    }
  } catch (e) {
    errorDetails = `Database error: ${e.message}`;
  }

  if (!booking) {
    return (
      <BookingConfirmationClient
        bookingId={bookingId}
        orderId={orderId}
        errorDetails={errorDetails}
      />
    );
  }

  const payment = booking.payment || null;
  const gatewayOrderNumber = booking.razorpayOrderId || payment?.razorpayOrderId || orderId || null;
  const receiptUrl = `/api/bookings/${booking.id}/receipt`;
  const confirmationState = getConfirmationState(booking, payment, paymentResult);

  return (
    <main className="min-h-screen bg-[#fafbfc] py-12 px-4 sm:px-6 lg:px-8 mt-16 font-sans">
      <div className="max-w-[1400px] mx-auto w-full space-y-8">

        {/* Status Header */}
        <div className="text-center bg-white rounded-3xl p-10 shadow-sm border border-gray-100 flex flex-col justify-center items-center">
          <div className={`flex items-center justify-center h-20 w-20 rounded-full mb-5 ring-8 ${confirmationState.tone === 'success' ? 'bg-emerald-50 ring-emerald-50/50' : confirmationState.tone === 'cancelled' ? 'bg-red-50 ring-red-50/50' : confirmationState.tone === 'advance' ? 'bg-blue-50 ring-blue-50/50' : 'bg-amber-50 ring-amber-50/50'}`}>
            {confirmationState.tone === 'success' ? (
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            ) : confirmationState.tone === 'cancelled' ? (
              <XCircle className="h-10 w-10 text-red-500" />
            ) : confirmationState.tone === 'advance' ? (
              <CheckCircle2 className="h-10 w-10 text-blue-500" />
            ) : (
              <Clock className="h-10 w-10 text-amber-500" />
            )}
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight mb-2">{confirmationState.title}</h1>
          <p className="text-lg text-gray-500 font-medium">{confirmationState.description}</p>
        </div>

        {/* Main Content Layout */}
        <div className="grid gap-8 lg:grid-cols-12">

          {/* Left Column - Experience & Payment Details */}
          <div className="lg:col-span-8 space-y-8">

            {/* Experience Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#EDFBFB] rounded-bl-[100px] -z-10 opacity-60" />
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-xl">
                  <MapPin className="w-5 h-5 text-[#327D81]" />
                </div>
                Experience Details
              </h2>

              <div className="mb-6">
                <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-2">
                  {booking.experience?.title || booking.experienceId || 'Experience'}
                </h3>
                {booking.package?.name && (
                  <div className="inline-flex items-center px-3 py-1 bg-gray-100 rounded-lg text-sm font-bold text-gray-700 uppercase tracking-wide">
                    {booking.package.name}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                {(booking.date || booking.experience?.dateTime || booking.event?.dateTime) && (
                  <div className="p-4 bg-gray-50 rounded-2xl flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-gray-500 font-semibold text-xs uppercase tracking-wider mb-1">
                      <Calendar className="w-4 h-4 text-[#327D81]" /> Booking Date
                    </div>
                    <div className="font-bold text-gray-900">
                      {new Date(booking.date || booking.experience?.dateTime || booking.event?.dateTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>
                )}
                <div className="p-4 bg-gray-50 rounded-2xl flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-gray-500 font-semibold text-xs uppercase tracking-wider mb-1">
                    <Users className="w-4 h-4 text-[#327D81]" /> Guests
                  </div>
                  <div className="font-bold text-gray-900">{booking.participants} {booking.participants === 1 ? 'person' : 'people'}</div>
                </div>
              </div>
            </div>

            {/* Payment Information Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                </div>
                Payment Information
              </h2>

              {payment ? (
                <div className="space-y-6">
                  <div className={`flex items-center justify-between p-5 rounded-2xl border ${confirmationState.tone === 'success' ? 'bg-emerald-50 border-emerald-100' : confirmationState.tone === 'cancelled' ? 'bg-red-50 border-red-100' : confirmationState.tone === 'advance' ? 'bg-blue-50 border-blue-100' : 'bg-amber-50 border-amber-100'}`}>
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white shadow-sm rounded-full flex items-center justify-center">
                        {confirmationState.tone === 'success' ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        ) : confirmationState.tone === 'cancelled' ? (
                          <XCircle className="w-6 h-6 text-red-500" />
                        ) : confirmationState.tone === 'advance' ? (
                          <CheckCircle2 className="w-6 h-6 text-blue-500" />
                        ) : (
                          <Clock className="w-6 h-6 text-amber-500" />
                        )}
                      </div>
                      <div>
                        <p className={`font-bold ${confirmationState.tone === 'success' ? 'text-emerald-900' : confirmationState.tone === 'cancelled' ? 'text-red-900' : confirmationState.tone === 'advance' ? 'text-blue-900' : 'text-amber-900'}`}>
                          {confirmationState.tone === 'success' ? 'Payment Successful' : confirmationState.tone === 'cancelled' ? 'Payment Cancelled' : confirmationState.tone === 'advance' ? 'Advance Paid' : 'Payment Pending'}
                        </p>
                        <p className={`text-sm font-medium ${confirmationState.tone === 'success' ? 'text-emerald-700' : confirmationState.tone === 'cancelled' ? 'text-red-700' : confirmationState.tone === 'advance' ? 'text-blue-700' : 'text-amber-700'}`}>
                          {confirmationState.tone === 'success' ? `Transaction completed via ${payment.paymentMethod}` : confirmationState.tone === 'cancelled' ? 'No amount was captured for this booking' : confirmationState.tone === 'advance' ? `Advance received via ${payment.paymentMethod} — remaining balance due` : `Awaiting final status from ${payment.paymentMethod}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-3xl font-black ${confirmationState.tone === 'success' ? 'text-emerald-900' : confirmationState.tone === 'cancelled' ? 'text-red-900' : confirmationState.tone === 'advance' ? 'text-blue-900' : 'text-amber-900'}`}>{CURRENCY_SYMBOL}{payment.amount}</p>
                      {confirmationState.tone === 'advance' && payment.remainingAmount > 0 && (
                        <p className="text-sm font-medium text-blue-600 mt-1">{CURRENCY_SYMBOL}{payment.remainingAmount} remaining</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm pt-2">
                    <div className="space-y-1">
                      <div className="text-gray-500 font-medium">Transaction Date</div>
                      <div className="font-bold text-gray-900 text-base">{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : '—'}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-gray-500 font-medium">Transaction Time</div>
                      <div className="font-bold text-gray-900 text-base">{payment.createdAt ? new Date(payment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</div>
                    </div>
                    {payment.razorpayPaymentId && (
                      <div className="space-y-1 sm:col-span-2">
                        <div className="text-gray-500 font-medium">HDFC Transaction ID</div>
                        <div className="font-mono font-bold text-gray-900 text-sm tracking-wide">{payment.razorpayPaymentId}</div>
                      </div>
                    )}
                    <div className="space-y-1 sm:col-span-2">
                      <div className="text-gray-500 font-medium">Order Number</div>
                      <div className="font-mono font-bold text-gray-900 text-base break-all">{gatewayOrderNumber || '—'}</div>
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <div className="text-gray-500 font-medium">Amount</div>
                      <div className="font-bold text-gray-900 text-base">{CURRENCY_SYMBOL}{payment.amount}</div>
                    </div>
                  </div>


                </div>
              ) : (
                <div className="flex items-center gap-4 p-5 bg-amber-50 rounded-2xl border border-amber-100">
                  <div className="w-10 h-10 bg-white shadow-sm rounded-full flex items-center justify-center">
                    <Clock className="w-5 h-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="font-bold text-amber-900">Payment Processing</p>
                    <p className="text-sm font-medium text-amber-700">Your payment record is currently processing.</p>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Right Column - Summary & Quick Actions */}
          <div className="lg:col-span-4 space-y-8">

            {/* Booking Summary Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 border-b border-gray-100 pb-4">
                <Receipt className="w-5 h-5 text-gray-400" />
                Summary
              </h2>

              <div className="space-y-5">
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-sm font-medium">Booking Status</span>
                  <div>
                    <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide ${booking.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-700' :
                      booking.status === 'PENDING' ? 'bg-amber-50 text-amber-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                      {booking.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-gray-500 text-sm font-medium">Booking Ref</span>
                  <span className="font-mono text-xs bg-gray-50 p-2.5 rounded-lg border border-gray-100 text-gray-700 break-all">{booking.id}</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-gray-500 text-sm font-medium">Order Number</span>
                  <span className="font-mono text-xs bg-gray-50 p-2.5 rounded-lg border border-gray-100 text-gray-700 break-all">{gatewayOrderNumber || '—'}</span>
                </div>

                {booking.totalPrice && (
                  <div className="pt-5 border-t border-gray-100 mt-2">
                    <div className="flex justify-between items-center bg-[#EDFBFB] p-4 rounded-xl">
                      <span className="text-sm font-bold text-[#13294B]">Total</span>
                      <span className="text-2xl font-black text-[#327D81]">{CURRENCY_SYMBOL}{booking.totalPrice}</span>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-100 mt-2">
                  <a
                    href={receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center w-full px-4 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-bold hover:bg-gray-800 transition-colors"
                  >
                    View / Print Receipt
                  </a>
                </div>
              </div>
            </div>

            {/* Customer Info Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2 border-b border-gray-100 pb-4">
                <User className="w-5 h-5 text-gray-400" />
                Customer
              </h2>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#EDFBFB] rounded-full flex items-center justify-center font-bold text-[#327D81] text-lg">
                  {booking.user ? booking.user.firstName?.charAt(0) : 'G'}
                </div>
                <div className="flex flex-col">
                  <p className="font-bold text-gray-900 text-base">
                    {booking.user ? `${booking.user.firstName} ${booking.user.lastName}` : 'Guest User'}
                  </p>
                  <p className="text-sm font-medium text-gray-500 flex items-center gap-1.5 mt-0.5">
                    <Mail className="w-3.5 h-3.5" />
                    {booking.user?.email || 'No email provided'}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions Component */}
            <ConfirmationActions bookingId={booking.id} payment={payment} />

          </div>
        </div>

        {/* Support Footer */}
        <div className="text-center pt-8 pb-4">
          <p className="text-sm font-medium text-gray-500">Need help with this booking? Contact us at <a href="mailto:mindsetmingle@gmail.com" className="text-[#327D81] font-bold hover:underline">mindsetmingle@gmail.com</a></p>
          <p className="mt-2 text-xs font-bold text-gray-400 uppercase tracking-widest">Mindset Mingle</p>
        </div>

      </div>
    </main>
  );
}
