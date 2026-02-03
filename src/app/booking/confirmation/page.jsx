import React from 'react';
import prisma from '@/lib/prisma';
import Razorpay from 'razorpay';
import ConfirmationActions from '@/components/ConfirmationActions';
import BookingConfirmationClient from './BookingConfirmationClient';

const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_test_RWmBtv1p2arUIw";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "wBb61X44SeWPNqmGu3iAv2uC";
const razorpay = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });

export default async function ConfirmationPage({ searchParams }) {
  const bookingId = searchParams?.bookingId || null;
  const orderId = searchParams?.orderId || null;

  console.log('[confirmation] Looking for booking with:', { bookingId, orderId });

  let booking = null;
  let errorDetails = null;
  
  try {
    if (bookingId) {
      console.log('[confirmation] Searching by bookingId:', bookingId);
      booking = await prisma.booking.findUnique({
        where: { id: String(bookingId) },
        include: { payment: true, experience: true, package: true, user: true },
      });
      console.log('[confirmation] Found booking:', booking ? `${booking.id} (status: ${booking.status})` : 'null');
    } else if (orderId) {
      console.log('[confirmation] Searching by orderId:', orderId);
      // try to fetch razorpay order and read receipt which we used to store booking id
      try {
        const rOrder = await razorpay.orders.fetch(orderId);
        const receipt = rOrder?.receipt;
        console.log('[confirmation] Razorpay order receipt:', receipt);
        if (receipt) {
          booking = await prisma.booking.findUnique({
            where: { id: String(receipt) },
            include: { payment: true, experience: true, package: true, user: true },
          });
          console.log('[confirmation] Found booking via receipt:', booking ? `${booking.id} (status: ${booking.status})` : 'null');
        }
      } catch (e) {
        console.error('[confirmation] Failed to fetch razorpay order or associated booking', e);
        errorDetails = `Failed to fetch Razorpay order: ${e.message}`;
      }
    } else {
      errorDetails = 'No bookingId or orderId provided in URL parameters';
    }
  } catch (e) {
    console.error('[confirmation] Error loading booking', e);
    errorDetails = `Database error: ${e.message}`;
  }

  if (!booking) {
    // Pass the search params to client component for retry logic
    return (
      <BookingConfirmationClient 
        bookingId={bookingId} 
        orderId={orderId} 
        errorDetails={errorDetails} 
      />
    );
  }

  const payment = booking.payment || null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
            <svg className="h-10 w-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Booking Confirmed!</h1>
          <p className="text-lg text-gray-600">Your experience has been successfully booked</p>
        </div>

        {/* Main Content Cards */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column - Experience Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Experience Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-4">
                <h2 className="text-xl font-semibold text-white">Experience Details</h2>
              </div>
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 bg-teal-100 rounded-lg flex items-center justify-center">
                      <svg className="w-8 h-8 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {booking.experience?.title || booking.experienceId || 'Experience'}
                    </h3>
                    {booking.package?.name && (
                      <div className="inline-block bg-teal-100 text-teal-800 px-3 py-1 rounded-full text-sm font-medium mb-3">
                        {booking.package.name}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-gray-600">Date:</span>
                        <span className="font-medium">{booking.date ? new Date(booking.date).toLocaleDateString() : '—'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-gray-600">Time:</span>
                        <span className="font-medium">{booking.date ? new Date(booking.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '—'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <span className="text-gray-600">Guests:</span>
                        <span className="font-medium">{booking.participants} {booking.participants === 1 ? 'person' : 'people'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Details Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                <h2 className="text-xl font-semibold text-white">Payment Information</h2>
              </div>
              <div className="p-6">
                {payment ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div>
                          <p className="font-semibold text-green-800">Payment Successful</p>
                          <p className="text-sm text-green-600">Transaction completed successfully</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-800">₹{payment.amount}</p>
                        <p className="text-sm text-green-600">{payment.paymentMethod}</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Payment Method:</span>
                          <span className="font-medium capitalize">{payment.paymentMethod}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Transaction Date:</span>
                          <span className="font-medium">{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : '—'}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Status:</span>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {payment.status}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Transaction Time:</span>
                          <span className="font-medium">{payment.createdAt ? new Date(payment.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '—'}</span>
                        </div>
                      </div>
                    </div>

                    {(payment.razorpayOrderId || payment.razorpayPaymentId) && (
                      <div className="border-t pt-4 space-y-2">
                        <p className="text-sm font-medium text-gray-700">Transaction IDs</p>
                        {payment.razorpayOrderId && (
                          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                            <span className="text-gray-600">Order ID:</span>
                            <span className="font-mono">{payment.razorpayOrderId}</span>
                          </div>
                        )}
                        {payment.razorpayPaymentId && (
                          <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                            <span className="text-gray-600">Payment ID:</span>
                            <span className="font-mono">{payment.razorpayPaymentId}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.854-.833-2.598 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-semibold text-yellow-800">Payment Processing</p>
                      <p className="text-sm text-yellow-600">Payment record is being processed</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Summary & Actions */}
          <div className="space-y-6">
            {/* Booking Summary Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                <h2 className="text-lg font-semibold text-white">Booking Summary</h2>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Status:</span>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' :
                    booking.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {booking.status}
                  </span>
                </div>
                
                <div className="border-t pt-4">
                  <p className="text-sm text-gray-600 mb-2">Booking Reference</p>
                  <p className="font-mono text-sm bg-gray-50 p-2 rounded border break-all">{booking.id}</p>
                </div>

                {booking.razorpayOrderId && (
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Order Reference</p>
                    <p className="font-mono text-sm bg-gray-50 p-2 rounded border break-all">{booking.razorpayOrderId}</p>
                  </div>
                )}

                {booking.totalPrice && (
                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold text-gray-900">Total Amount</span>
                      <span className="text-2xl font-bold text-teal-600">₹{booking.totalPrice}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Info Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-4">
                <h2 className="text-lg font-semibold text-white">Customer Information</h2>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {booking.user ? `${booking.user.firstName} ${booking.user.lastName}` : 'Guest'}
                    </p>
                    <p className="text-sm text-gray-600">{booking.user?.email || ''}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <ConfirmationActions bookingId={booking.id} payment={payment} />
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Need help? Contact our support team at support@mindsetmingle.com</p>
          <p className="mt-1">Thank you for choosing Mindset Mingle!</p>
        </div>
      </div>
    </main>
  );
}
