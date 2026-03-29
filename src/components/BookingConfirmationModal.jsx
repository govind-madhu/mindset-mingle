"use client";

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import ConfirmationActions from '@/components/ConfirmationActions';
import { CURRENCY_SYMBOL } from "@/lib/constants";

export default function BookingConfirmationModal({ isOpen, onClose, bookingId, orderId }) {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || (!bookingId && !orderId)) {
      return;
    }

    const fetchBooking = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const params = new URLSearchParams();
        if (bookingId) params.append('bookingId', bookingId);
        if (orderId) params.append('orderId', orderId);
        
        const response = await fetch(`/api/booking/confirmation?${params.toString()}`);
        
        if (!response.ok) {
          throw new Error('Failed to load booking details');
        }
        
        const data = await response.json();
        setBooking(data);
      } catch (err) {
        console.error('Error fetching booking:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [isOpen, bookingId, orderId]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const payment = booking?.payment || null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] overflow-auto print:static print:h-auto print:w-full print:bg-white print-wrapper">
      <style>{`
        @media print {
          body > *:not(.print-wrapper) {
            display: none !important;
          }
          body {
            background-color: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          @page { margin: 10mm; }
        }
      `}</style>

      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity print:hidden"
        onClick={onClose}
        style={{ backdropFilter: 'blur(4px)' }}
      />
      
      {/* Modal Content */}
      <div className="relative z-[10000] min-h-screen flex items-center justify-center p-4 py-8 print:block print:p-0 print:m-0 print:min-h-0">
        <div className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-slideUp overflow-hidden print:max-h-none print:shadow-none print:border-none print:bg-none print:bg-white print:overflow-visible">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 bg-white rounded-full p-2 hover:bg-gray-100 transition-colors shadow-md print:hidden"
            aria-label="Close"
          >
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="overflow-y-auto flex-1 px-6 sm:px-8 pt-6 sm:pt-8 pb-6 sm:pb-8 modal-scrollable print:overflow-visible print:p-0 print:block">
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
                <p className="mt-4 text-gray-600">Loading booking details...</p>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-4 animate-bounce">
                  <svg className="h-10 w-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Booking</h3>
                <p className="text-gray-600">{error}</p>
                <button
                  onClick={onClose}
                  className="mt-6 px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                >
                  Close
                </button>
              </div>
            ) : booking ? (
              <>
                {/* Success Header */}
                <div className="text-center mb-8">
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4 animate-scaleIn">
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
                                <p className="text-2xl font-bold text-green-800">{CURRENCY_SYMBOL}{payment.amount}</p>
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
                        ) : booking?.totalPrice === 0 ? (
                          <div className="flex items-center gap-3 p-4 bg-teal-50 rounded-lg border border-teal-200">
                            <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                              <svg className="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                            <div>
                              <p className="font-semibold text-teal-800">Free Booking</p>
                              <p className="text-sm text-teal-600">No payment is required for this event</p>
                            </div>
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
                              <span className="text-2xl font-bold text-teal-600">{CURRENCY_SYMBOL}{booking.totalPrice}</span>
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
                    <ConfirmationActions bookingId={booking.id} payment={payment} isModal={true} onClose={onClose} />
                  </div>
                </div>

                {/* Additional Info */}
                <div className="mt-8 text-center text-sm text-gray-500">
                  <p>Need help? Contact our support team at support@mindsetmingle.com</p>
                  <p className="mt-1">Thank you for choosing Mindset Mingle!</p>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
