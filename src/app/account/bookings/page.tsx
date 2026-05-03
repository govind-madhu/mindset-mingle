'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar, MapPin, Clock, Users, ChevronDown, ChevronUp } from 'lucide-react';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import { useToast } from '@/components/ToastContainer';

const getRemainingAmountDue = (booking: any) => {
  const total = Number(booking?.totalPrice || 0);
  const paid = Number(booking?.payment?.amount || 0);
  const explicitRemaining = Number(booking?.payment?.remainingAmount || 0);

  if (explicitRemaining > 0) return explicitRemaining;

  const computedRemaining = total - paid;
  return computedRemaining > 0 ? computedRemaining : 0;
};

const canPayRemainingNow = (booking: any) => {
  // Show Pay Remaining button if:
  // - Total price is set
  // - Some amount has been paid (payment.amount > 0)
  // - Balance remains (getRemainingAmountDue > 0)
  // - Payment is not already fully paid or cancelled
  const paymentStatus = String(booking?.payment?.status || '').toUpperCase();
  const paidAmount = Number(booking?.payment?.amount || 0);
  const totalPrice = Number(booking?.totalPrice || 0);
  const remaining = getRemainingAmountDue(booking);

  // Show if: partial payment made AND balance remains AND not fully paid/cancelled
  return (
    totalPrice > 0 &&
    paidAmount > 0 &&
    remaining > 0 &&
    paymentStatus !== 'PAID' &&
    paymentStatus !== 'CANCELLED'
  );
};

export default function BookingsPage() {
  const toast = useToast();
  const paymentToastHandledRef = useRef(false);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState<{ upcoming: any[]; past: any[]; cancelled: any[] }>({ upcoming: [], past: [], cancelled: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedBookings, setExpandedBookings] = useState<Set<string>>(new Set());

  // Reschedule Modal State
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | null>(null);
  const [processing, setProcessing] = useState(false);
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);

  // Cancellation Modal State
  const [cancellationModalOpen, setCancellationModalOpen] = useState(false);
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<any>(null);
  const [cancellationReason, setCancellationReason] = useState('');

  const toggleBookingExpansion = (bookingId: string) => {
    const newExpanded = new Set(expandedBookings);
    if (newExpanded.has(bookingId)) {
      newExpanded.delete(bookingId);
    } else {
      newExpanded.add(bookingId);
    }
    setExpandedBookings(newExpanded);
  };

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/bookings?view=my_bookings&t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to fetch bookings');
      const data = await res.json();
      const allBookings = Array.isArray(data) ? data : [];

      console.log('[bookings-page] Fetched bookings:', allBookings);

      // Split into upcoming, past and cancelled
      const now = new Date();
      now.setHours(0, 0, 0, 0); // Set to start of today for proper comparison

      const sortByLatest = (items: any[]) =>
        [...items].sort((a, b) => {
          const aCreated = new Date(a?.createdAt || 0).getTime();
          const bCreated = new Date(b?.createdAt || 0).getTime();
          return bCreated - aCreated;
        });

      const cancelled = sortByLatest(allBookings.filter((b: any) => b.status === 'CANCELLED'));

      const upcoming = sortByLatest(allBookings.filter((b: any) => {
        const bookingDate = new Date(b.date);
        if (Number.isNaN(bookingDate.getTime())) {
          // Avoid dropping malformed records from UI
          return b.status !== 'CANCELLED';
        }
        bookingDate.setHours(0, 0, 0, 0);
        // Include CANCELLATION_REQUESTED in upcoming if date is future
        return bookingDate >= now && b.status !== 'CANCELLED';
      }));

      const past = sortByLatest(allBookings.filter((b: any) => {
        const bookingDate = new Date(b.date);
        if (Number.isNaN(bookingDate.getTime())) return false;
        bookingDate.setHours(0, 0, 0, 0);
        return bookingDate < now && b.status !== 'CANCELLED';
      }));

      console.log('[bookings-page] Processed bookings:', { upcoming: upcoming.length, past: past.length, cancelled: cancelled.length });
      setBookings({ upcoming, past, cancelled });
    } catch (err: any) {
      console.error('[bookings-page] Error:', err);
      setError(err.message || 'Error fetching bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Auto-refetch bookings after payment is completed
  // This handles the case when user returns from payment gateway
  useEffect(() => {
    // Check if there are any search params that indicate payment completion
    const searchParams = new URLSearchParams(window.location.search);
    const paymentResult = searchParams.get('paymentResult');
    const bookingId = searchParams.get('bookingId');
    const orderId = searchParams.get('orderId');
    const paymentGateway = searchParams.get('paymentGateway');
    const paymentStatus = String(searchParams.get('paymentStatus') || '');

    const hasGatewayCallback = Boolean(
      paymentGateway === 'HDFC' && (paymentResult || paymentStatus || bookingId || orderId)
    );

    if (!hasGatewayCallback) {
      paymentToastHandledRef.current = false;
      return;
    }

    if (paymentToastHandledRef.current) return;

    paymentToastHandledRef.current = true;

    const normalizedStatus = paymentStatus.toUpperCase();
    const isCancelled =
      paymentResult === 'cancelled' ||
      /CANCEL|ABORT|FAIL|DECLIN|AUTHENTICATION_FAILED|AUTHORIZATION_FAILED/.test(normalizedStatus);
    const isSuccess = paymentResult === 'success' || /CHARGED|CAPTURED|COD_INITIATED/.test(normalizedStatus);

    console.log('[bookings-page] Payment callback received, refreshing bookings...', {
      paymentResult,
      paymentStatus,
      bookingId,
      orderId,
      isCancelled,
      isSuccess,
    });

    // Clean up URL params immediately to avoid duplicate toast on re-render/navigation.
    const cleanedUrl = new URL(window.location.href);
    cleanedUrl.searchParams.delete('paymentResult');
    cleanedUrl.searchParams.delete('bookingId');
    cleanedUrl.searchParams.delete('orderId');
    cleanedUrl.searchParams.delete('paymentStatus');
    cleanedUrl.searchParams.delete('paymentGateway');
    if (cleanedUrl.toString() !== window.location.href) {
      window.history.replaceState({}, '', cleanedUrl.toString());
    }

    if (isCancelled) {
      toast.showError('Payment cancelled', 'Payment was cancelled. No amount was charged.');
    } else if (isSuccess) {
      toast.showSuccess('Payment successful', 'Your payment has been completed successfully.');
    }
    
    // Give backend a moment to process the payment verification
    const timer = setTimeout(async () => {
      // Force-sync latest payment status from gateway for HDFC callbacks.
      if (bookingId) {
        try {
          await fetch(`/api/bookings/${bookingId}/payment-status`, { method: 'POST' });
        } catch (syncErr) {
          console.warn('[bookings-page] Failed to sync payment status from callback:', syncErr);
        }
      }

      fetchBookings();
    }, 1000);

    return () => clearTimeout(timer);
  }, [fetchBookings, toast]);

  const handleCancelBooking = (booking: any) => {
    setSelectedBookingForCancel(booking);
    setCancellationReason('');
    setCancellationModalOpen(true);
  };

  const submitCancellation = async () => {
    if (!selectedBookingForCancel) return;

    try {
      setProcessing(true);
      const res = await fetch(`/api/bookings/${selectedBookingForCancel.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cancellationReason }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to cancel booking');
      }

      // Close modal and refresh bookings
      setCancellationModalOpen(false);
      setSelectedBookingForCancel(null);
      await fetchBookings();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel booking');
    } finally {
      setProcessing(false);
    }
  };

  const openRescheduleModal = (booking: any) => {
    setSelectedBooking(booking);
    // Format date for input (YYYY-MM-DD)
    const date = new Date(booking.date);
    setRescheduleDate(isNaN(date.getTime()) ? new Date() : date);
    setRescheduleModalOpen(true);
  };

  const handlePayFullAmount = async (booking: any) => {
    if (!booking?.id || payingBookingId) return;

    try {
      setPayingBookingId(booking.id);
      const res = await fetch(`/api/bookings/${booking.id}/pay-remaining`, { method: 'POST' });
      const data = await res.json();

      if (!res.ok || !data.redirectUrl) {
        throw new Error(data?.error || 'Failed to initiate full payment');
      }

      window.location.href = data.redirectUrl;
    } catch (err: any) {
      alert(err.message || 'Failed to initiate full payment');
    } finally {
      setPayingBookingId(null);
    }
  };

  const submitReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    try {
      setProcessing(true);
      if (!rescheduleDate) {
        throw new Error('Please select a date');
      }

      const res = await fetch(`/api/bookings/${selectedBooking.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date: rescheduleDate.toISOString().split('T')[0],
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to reschedule booking');
      }

      setRescheduleModalOpen(false);
      await fetchBookings();
    } catch (err: any) {
      alert(err.message || 'Failed to reschedule booking');
    } finally {
      setProcessing(false);
    }
  };

  // const bookings = {
  //   upcoming: [
  //     {
  //       id: 1,
  //       experience: 'Kerala Cooking Class',
  //       location: 'Kochi, India',
  //       date: '2024-07-15',
  //       time: '10:00 AM',
  //       participants: 2,
  //       status: 'confirmed',
  //     },
  //     {
  //       id: 2,
  //       experience: 'Bangkok Temple Tour',
  //       location: 'Bangkok, Thailand',
  //       date: '2024-08-20',
  //       time: '9:00 AM',
  //       participants: 4,
  //       status: 'confirmed',
  //     },
  //   ],
  //   past: [
  //     {
  //       id: 3,
  //       experience: 'Tokyo Sushi Making',
  //       location: 'Tokyo, Japan',
  //       date: '2024-03-10',
  //       time: '2:00 PM',
  //       participants: 2,
  //       status: 'completed',
  //     },
  //   ],
  // };

  const getStatusColor = (status: string) => {
    const normalizedStatus = status?.toUpperCase();
    switch (normalizedStatus) {
      case 'CONFIRMED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'COMPLETED':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CANCELLATION_REQUESTED':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    const normalizedStatus = status?.toUpperCase();
    switch (normalizedStatus) {
      case 'PAID':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'PAID_ADVANCE':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PARTIALLY_PAID':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const isAdvancePaid = (booking: any) => canPayRemainingNow(booking);

  const formatAmount = (amount: any) => {
    const value = Number(amount || 0);
    return `${CURRENCY_SYMBOL}${value.toLocaleString('en-IN')}`;
  };

  return (
    <div>
      <div className="md:flex md:items-center md:justify-between mb-6">
        <div className="flex-1 min-w-0 mt-6 ml-6">
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
            My Bookings
          </h2>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8 ml-6" aria-label="Tabs">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`${activeTab === 'upcoming'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Upcoming
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`${activeTab === 'past'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Past
          </button>
          <button
            onClick={() => setActiveTab('cancelled')}
            className={`${activeTab === 'cancelled'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Cancelled
          </button>
        </nav>
      </div>

      {/* Bookings List */}
      <div className="mt-6 px-4 md:px-6 pb-8">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white shadow-sm border border-gray-200 rounded-lg p-6 animate-pulse">
                <div className="flex items-center space-x-4">
                  <div className="rounded-lg bg-gray-200 h-14 w-14 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                  <div className="h-6 bg-gray-200 rounded w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : bookings[activeTab as keyof typeof bookings].length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings</h3>
            <p className="mt-1 text-sm text-gray-500 text-center px-4">
              {activeTab === 'upcoming'
                ? "You don't have any upcoming bookings."
                : activeTab === 'past'
                  ? "You don't have any past bookings."
                  : "You don't have any cancelled bookings."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Desktop Table View */}
            <div className="hidden md:block bg-white shadow-sm border border-gray-200 rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Experience/Event
                    </th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Booking Status
                    </th>
                    <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Payment Status
                    </th>
                    <th scope="col" className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider w-16">
                      {/* Expand */}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {bookings[activeTab as keyof typeof bookings].map((booking) => (
                    <React.Fragment key={booking.id}>
                      <tr
                        className="hover:bg-blue-50 cursor-pointer transition-colors duration-150 ease-in-out border-b border-gray-100 last:border-b-0"
                        onClick={() => toggleBookingExpansion(booking.id)}
                      >
                        <td className="px-6 py-5">
                          <div className="text-sm font-medium text-gray-900 truncate max-w-xs">
                            {booking.experience?.title || booking.event?.title || 'Experience/Event'}
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <div className="text-sm text-gray-700 font-medium">
                            {new Date(booking.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <span
                            className={`inline-flex w-fit px-3 py-1 text-xs leading-5 font-semibold rounded-full ${booking.cancellationRequested ? 'bg-orange-100 text-orange-800 border-orange-200' : getStatusColor(
                              booking.status
                            )}`}
                          >
                            {(booking.cancellationRequested
                              ? 'Cancellation Requested'
                              : booking.status.charAt(0).toUpperCase() + booking.status.slice(1).toLowerCase()
                            )}
                          </span>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap">
                          <span
                            className={`inline-flex w-fit px-3 py-1 text-xs leading-5 font-semibold rounded-full border ${getPaymentStatusColor(booking.payment?.status || 'PENDING')}`}
                          >
                            {booking.payment?.status || 'PENDING'}
                          </span>
                        </td>
                        <td className="px-6 py-5 whitespace-nowrap text-center">
                          <div className="flex justify-center">
                            {expandedBookings.has(booking.id) ? (
                              <ChevronUp className="h-5 w-5 text-gray-500" />
                            ) : (
                              <ChevronDown className="h-5 w-5 text-gray-500" />
                            )}
                          </div>
                        </td>
                      </tr>
                      {expandedBookings.has(booking.id) && (
                        <tr key={`${booking.id}-details`}>
                          <td colSpan={5} className="px-0 py-0">
                            <div className="bg-gradient-to-r from-blue-50 to-gray-50 border-t border-blue-100">
                              <div className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                                  <div className="md:col-span-8 space-y-4">
                                    <div className="rounded-xl border border-gray-200 bg-white/70 p-4">
                                      <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3">Trip Details</p>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 flex items-center">
                                            <MapPin className="mr-1.5 h-4 w-4 text-gray-400" />
                                            Location
                                          </p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {booking.experience?.location || booking.event?.location?.name || 'Location not specified'}
                                          </p>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 flex items-center">
                                            <Clock className="mr-1.5 h-4 w-4 text-gray-400" />
                                            Time
                                          </p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {booking.time || 'Time not specified'}
                                          </p>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 flex items-center">
                                            <Users className="mr-1.5 h-4 w-4 text-gray-400" />
                                            Participants
                                          </p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900">{booking.participants}</p>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500">Booked On</p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900">
                                            {new Date(booking.createdAt).toLocaleDateString('en-US', {
                                              year: 'numeric',
                                              month: 'short',
                                              day: 'numeric'
                                            })}
                                          </p>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="rounded-xl border border-gray-200 bg-white/70 p-4">
                                      <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3">Payment Details</p>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                                        <div>
                                          <p className="text-xs font-medium text-gray-500">Total Price</p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900">{formatAmount(booking.totalPrice)}</p>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500">Amount Paid</p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900">{formatAmount(booking.payment?.amount)}</p>
                                        </div>
                                        {isAdvancePaid(booking) && (
                                          <div>
                                            <p className="text-xs font-medium text-blue-600">Remaining Amount</p>
                                            <p className="mt-1 text-sm font-bold text-blue-700">{formatAmount(getRemainingAmountDue(booking))}</p>
                                          </div>
                                        )}
                                        <div>
                                          <p className="text-xs font-medium text-gray-500">Booking Status</p>
                                          <div className="mt-1">
                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-md border ${getStatusColor(booking.status)}`}>
                                              {booking.cancellationRequested ? 'Cancellation Requested' : (booking.status.charAt(0).toUpperCase() + booking.status.slice(1).toLowerCase())}
                                            </span>
                                          </div>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500">Payment Status</p>
                                          <div className="mt-1">
                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-md border ${getPaymentStatusColor(booking.payment?.status || 'PENDING')}`}>
                                              {booking.payment?.status || 'PENDING'}
                                            </span>
                                          </div>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500">Payment Method</p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900 uppercase">{booking.payment?.paymentMethod || 'N/A'}</p>
                                        </div>
                                        <div className="sm:col-span-2">
                                          <p className="text-xs font-medium text-gray-500">Booking ID</p>
                                          <p className="mt-1 text-sm font-semibold text-gray-900 break-all">{booking.id}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="md:col-span-4">
                                    <div className="rounded-xl border border-gray-200 bg-white/80 p-4 md:sticky md:top-4">
                                      <p className="text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-3">Actions</p>
                                      <div className="space-y-2">
                                        <ActionButtons 
                                          activeTab={activeTab} 
                                          booking={booking} 
                                          processing={processing} 
                                          payingBookingId={payingBookingId}
                                          onReschedule={openRescheduleModal}
                                          onCancel={handleCancelBooking}
                                          onPayFullAmount={handlePayFullAmount}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                {(booking.userCancellationReason || booking.cancellationReason) && (
                                  <div className="mt-5 p-3 bg-red-50 rounded-xl border border-red-100">
                                    <p className="text-[11px] font-bold text-red-500 uppercase tracking-widest mb-1">Cancellation Detail</p>
                                    <p className="text-sm text-red-700">
                                      {booking.userCancellationReason || booking.cancellationReason}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4">
              {bookings[activeTab as keyof typeof bookings].map((booking) => (
                <div 
                  key={booking.id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                >
                  <div 
                    className="p-5 flex flex-col gap-3"
                    onClick={() => toggleBookingExpansion(booking.id)}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <h3 className="text-base font-bold text-gray-900 leading-tight pr-4">
                        {booking.experience?.title || booking.event?.title || 'Experience/Event'}
                      </h3>
                      <div className="shrink-0 flex flex-col items-end gap-1">
                        <span
                          className={`inline-flex px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${booking.cancellationRequested ? 'bg-orange-100 text-orange-800' : getStatusColor(
                            booking.status
                          )}`}
                        >
                          {`Booking: ${booking.cancellationRequested ? 'Requested' : booking.status}`}
                        </span>
                        <span
                          className={`inline-flex px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider border ${getPaymentStatusColor(booking.payment?.status || 'PENDING')}`}
                        >
                          {`Payment: ${booking.payment?.status || 'PENDING'}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-blue-500" />
                        {new Date(booking.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-500" />
                        {booking.participants} {booking.participants === 1 ? 'Guest' : 'Guests'}
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <div className="text-sm font-black text-gray-900">
                        Total: {formatAmount(booking.totalPrice)}
                      </div>
                      <div className="flex items-center gap-1 text-blue-600 text-xs font-bold">
                        {expandedBookings.has(booking.id) ? 'Show less' : 'View details'}
                        {expandedBookings.has(booking.id) ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                  </div>

                  {expandedBookings.has(booking.id) && (
                    <div className="px-5 pb-5 pt-2 border-t border-gray-50 bg-gray-50/50 space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <div className="flex items-start gap-3">
                          <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Location</p>
                            <p className="text-sm font-semibold text-gray-700">
                              {booking.experience?.location || booking.event?.location?.name || 'Not specified'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Clock className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Time</p>
                            <p className="text-sm font-semibold text-gray-700">
                              {booking.time || 'Not specified'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Users className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Participants</p>
                            <p className="text-sm font-semibold text-gray-700">
                              {booking.participants}
                            </p>
                          </div>
                        </div>
                        <div className="p-3 bg-white rounded-xl border border-gray-200">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Payment Summary</p>
                          <div className="space-y-2.5 text-xs text-gray-700">
                            <p>Total Price: <span className="font-semibold">{formatAmount(booking.totalPrice)}</span></p>
                            <p>Amount Paid: <span className="font-semibold">{formatAmount(booking.payment?.amount)}</span></p>
                            {isAdvancePaid(booking) && (
                              <p className="text-blue-700">Remaining: <span className="font-semibold">{formatAmount(getRemainingAmountDue(booking))}</span></p>
                            )}
                            <p>Method: <span className="font-semibold uppercase">{booking.payment?.paymentMethod || 'N/A'}</span></p>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-gray-600">Booking Status:</span>
                              <span className={`inline-flex px-2 py-1 text-[10px] font-bold rounded border ${getStatusColor(booking.status)}`}>
                                {booking.cancellationRequested ? 'Cancellation Requested' : (booking.status.charAt(0).toUpperCase() + booking.status.slice(1).toLowerCase())}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-gray-600">Payment Status:</span>
                              <span className={`inline-flex px-2 py-1 text-[10px] font-bold rounded border ${getPaymentStatusColor(booking.payment?.status || 'PENDING')}`}>
                                {booking.payment?.status || 'PENDING'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {(booking.userCancellationReason || booking.cancellationReason) && (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                          <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-1">Cancellation Detail</p>
                          <p className="text-xs font-medium text-red-700">
                            {booking.userCancellationReason || booking.cancellationReason}
                          </p>
                        </div>
                      )}

                      <div className="pt-2">
                        <ActionButtons 
                          activeTab={activeTab} 
                          booking={booking} 
                          processing={processing} 
                          payingBookingId={payingBookingId}
                          onReschedule={openRescheduleModal}
                          onCancel={handleCancelBooking}
                          onPayFullAmount={handlePayFullAmount}
                          isMobile={true}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setRescheduleModalOpen(false)}>
              <div className="absolute inset-0 bg-gray-900 opacity-60 backdrop-blur-sm"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

            <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-gray-100">
              <div className="bg-white px-8 pt-8 pb-6">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                    <h3 className="text-2xl font-bold text-gray-900" id="modal-title">
                      Reschedule Booking
                    </h3>
                    <p className="mt-2 text-sm text-gray-500">
                      Choose a new time for: <span className="font-semibold text-gray-700">{selectedBooking.experience?.title || selectedBooking.event?.title}</span>
                    </p>

                    <form onSubmit={submitReschedule} id="reschedule-form" className="mt-6 space-y-6">
                      <div className="grid grid-cols-1 gap-6">
                        <div className="col-span-1">
                          <label htmlFor="date" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Date</label>
                          <div className="relative">
                            <DatePicker
                              id="date"
                              selected={rescheduleDate}
                              onChange={(date) => setRescheduleDate(date)}
                              minDate={new Date()}
                              dateFormat="dd/MM/yyyy"
                              placeholderText="Select a date"
                              className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm py-3 pl-10 pr-4 bg-gray-50 transition-all focus:bg-white"
                              showPopperArrow={false}
                              popperPlacement="bottom-start"
                              popperClassName="reschedule-datepicker-popper"
                              wrapperClassName="reschedule-datepicker-wrapper"
                              calendarClassName="reschedule-datepicker-calendar"
                              portalId="reschedule-datepicker-portal"
                            />
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                          </div>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-8 py-5 sm:flex sm:flex-row-reverse border-t border-gray-100">
                <button
                  type="submit"
                  form="reschedule-form"
                  disabled={processing}
                  className="w-full inline-flex justify-center rounded-xl border border-transparent shadow-lg shadow-blue-200 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-base font-medium text-white hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 transition-all transform hover:-translate-y-0.5"
                >
                  {processing ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving...
                    </span>
                  ) : 'Confirm Change'}
                </button>
                <button
                  type="button"
                  onClick={() => setRescheduleModalOpen(false)}
                  className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-200 shadow-sm px-6 py-3 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {cancellationModalOpen && selectedBookingForCancel && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setCancellationModalOpen(false)}>
              <div className="absolute inset-0 bg-gray-900 opacity-60 backdrop-blur-sm"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

            <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-red-50">
              <div className="relative bg-white px-8 pt-8 pb-6">
                <div className="absolute top-0 right-0 pt-6 pr-6">
                  <button onClick={() => setCancellationModalOpen(false)} className="bg-white rounded-full p-1 text-gray-400 hover:text-gray-500 focus:outline-none">
                    <span className="sr-only">Close</span>
                    <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-12 sm:w-12">
                    <svg className="h-6 w-6 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-5 sm:text-left w-full">
                    <h3 className="text-2xl font-bold text-gray-900" id="modal-title">
                      Request Cancellation
                    </h3>
                    <p className="mt-2 text-sm text-gray-500">
                      Are you sure you want to cancel your booking for <span className="font-semibold text-gray-800">{selectedBookingForCancel.experience?.title || selectedBookingForCancel.event?.title}</span>? This action cannot be undone immediately.
                    </p>

                    <div className="mt-6">
                      <label htmlFor="cancellationReason" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        Reason for Cancellation (Optional)
                      </label>
                      <textarea
                        id="cancellationReason"
                        rows={3}
                        className="block w-full rounded-xl border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm py-3 px-4 bg-gray-50 transition-all focus:bg-white resize-none"
                        placeholder="Please tell us why you are cancelling..."
                        value={cancellationReason}
                        onChange={(e) => setCancellationReason(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-8 py-5 sm:flex sm:flex-row-reverse border-t border-gray-100">
                <button
                  type="button"
                  onClick={submitCancellation}
                  disabled={processing}
                  className="w-full inline-flex justify-center rounded-xl border border-transparent shadow-lg shadow-red-200 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-base font-medium text-white hover:from-red-700 hover:to-red-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 transition-all transform hover:-translate-y-0.5"
                >
                  {processing ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : 'Confirm Cancellation'}
                </button>
                <button
                  type="button"
                  onClick={() => setCancellationModalOpen(false)}
                  className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-200 shadow-sm px-6 py-3 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-all"
                >
                  Keep Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const ActionButtons = ({ activeTab, booking, processing, payingBookingId, onReschedule, onCancel, onPayFullAmount, isMobile = false }: any) => {
  const hasPendingFullPayment = canPayRemainingNow(booking);
  const remainingAmount = getRemainingAmountDue(booking);

  if (activeTab === 'upcoming') {
    return (
      <div className={`flex ${isMobile ? 'flex-row gap-3' : 'flex-col space-y-2'}`}>
        {hasPendingFullPayment && (
          <button
            type="button"
            onClick={() => onPayFullAmount(booking)}
            disabled={processing || payingBookingId === booking.id || booking.cancellationRequested || booking.status === 'COMPLETED'}
            className={`${isMobile ? 'flex-1' : 'w-full'} inline-flex justify-center items-center px-4 py-2 border border-transparent shadow-sm text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none disabled:opacity-50 transition-colors`}
          >
            {payingBookingId === booking.id ? 'Redirecting...' : `Pay Remaining ${CURRENCY_SYMBOL}${remainingAmount.toLocaleString('en-IN')}`}
          </button>
        )}
        <button
          type="button"
          onClick={() => onReschedule(booking)}
          disabled={processing || booking.cancellationRequested || booking.status === 'COMPLETED'}
          className={`${isMobile ? 'flex-1' : 'w-full'} inline-flex justify-center items-center px-4 py-2 border border-blue-200 shadow-sm text-sm font-semibold rounded-xl text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none disabled:opacity-50 transition-colors`}
        >
          Reschedule
        </button>
        <button
          type="button"
          onClick={() => onCancel(booking)}
          disabled={processing || booking.cancellationRequested || booking.status === 'COMPLETED'}
          className={`${isMobile ? 'flex-1' : 'w-full'} inline-flex justify-center items-center px-4 py-2 border border-transparent shadow-sm text-sm font-semibold rounded-xl text-white bg-red-500 hover:bg-red-600 focus:outline-none disabled:opacity-50 transition-colors`}
        >
          {booking.cancellationRequested ? 'Requested' : 'Cancel'}
        </button>
      </div>
    );
  }

  if (activeTab === 'cancelled') {
    return (
      <button
        type="button"
        className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-200 shadow-sm text-sm font-semibold rounded-xl text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors"
      >
        View Details
      </button>
    );
  }

  // Past Tab
  return (
    <div className={`flex ${isMobile ? 'flex-row gap-3' : 'flex-col space-y-2'}`}>
      <button
        type="button"
        className={`${isMobile ? 'flex-1' : 'w-full'} inline-flex justify-center items-center px-4 py-2 border border-gray-200 shadow-sm text-sm font-semibold rounded-xl text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition-colors`}
      >
        Details
      </button>
      <button
        type="button"
        className={`${isMobile ? 'flex-1' : 'w-full'} inline-flex justify-center items-center px-4 py-2 border border-transparent shadow-sm text-sm font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-700 focus:outline-none transition-colors`}
      >
        Book Again
      </button>
    </div>
  );
}; 