"use client";

import { useState, useEffect, useCallback } from "react";
import withAuth, { withHostOrAdminAuth } from '@/components/withAuth';
import { getAuthUser } from '@/lib/adminAuth';
import {
  Search,
  Calendar,
  User,
  CreditCard,
  CheckCircle,
  XCircle,
  Eye,
} from "lucide-react";
import { CURRENCY_SYMBOL } from "@/lib/constants";

type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "CANCELLATION_REQUESTED";
type PaymentStatus = "PAID_ADVANCE" | "PAID" | "REFUNDED" | "paid_advance" | "paid" | "refunded";

interface BookingUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

interface BookingExperience {
  id: string;
  title: string;
  price: number;
  location: string;
  imageUrl?: string;
  rating?: number;
  media?: { url: string }[];
}

interface BookingEvent {
  id: number;
  title: string;
  price: number;
  thumbnailUrl?: string;
  imageUrl?: string;
}

interface BookingPayment {
  id: string;
  amount: number;
  status: string;
}

interface BookingCommission {
  id: string;
  userId: string;
  roleLevel: string;
  commissionAmount: number;
}

interface BookingFinance {
  hostId?: string | null;
  locationHeadId?: string | null;
  grossBookingValue: number;
  hostPayoutAmount: number;
  platformGrossCommission: number;
  locationHeadCommissionAmount: number;
  mimiRetainedAmount: number;
}

interface Booking {
  id: string;
  userId: string;
  experienceId?: string;
  eventId?: number;
  date: string;
  time: string;
  participants: number;
  status: BookingStatus;
  cancellationRequested?: boolean;
  cancellationReason?: string;
  userCancellationReason?: string;
  totalPrice?: number;
  createdAt: string;
  updatedAt: string;
  user: BookingUser;
  experience?: BookingExperience;
  event?: BookingEvent;
  payment?: BookingPayment;
  commission?: BookingCommission[];
  finance?: BookingFinance;
}

function BookingsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'cancellation_requests' | 'cancelled'>('all');
  const activeTabIndex = activeTab === 'all' ? 0 : activeTab === 'cancellation_requests' ? 1 : 2;

  // Action Modal State
  const [actionModal, setActionModal] = useState<{
    open: boolean;
    bookingId: string | null;
    type: 'APPROVE' | 'REJECT' | null;
    reason: string;
  }>({
    open: false,
    bookingId: null,
    type: null,
    reason: '',
  });

  const [currentUser, setCurrentUser] = useState<{ id: string; role: string; locationCountryId?: string; locationIds?: string[] } | null>(null);

  // Get current user from unified auth (supports both NextAuth and custom login)
  useEffect(() => {
    const user = getAuthUser();
    if (user) {
      setCurrentUser(user);
    }
  }, []);

  // Permission helpers
  const canProcessRefund = currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER';
  const canConfirmCancel = true; // All roles can confirm/cancel
  const isHost = currentUser?.role === 'HOST';

  const fetchBookings = useCallback(async () => {
    try {
      // Don't set loading to true here if we want background refresh
      // But for initial load it's already true by default state

      const res = await fetch("/api/bookings");
      if (!res.ok) {
        throw new Error('Failed to fetch bookings');
      }
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setMessage({ type: 'error', text: 'Failed to load bookings' });
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Auto-hide success messages after 3 seconds
  useEffect(() => {
    if (message?.type === 'success') {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch (error) {
      return dateString;
    }
  };

  const normalizePaymentStatus = (status: string | undefined): string => {
    if (!status) return 'PAID';
    return status.toUpperCase();
  };

  const getPaymentStatusDisplay = (status: string | undefined): string => {
    const normalized = normalizePaymentStatus(status);
    // Show -- for old pending bookings
    if (normalized === 'PENDING') return '--';
    // Replace underscores with spaces for display
    return normalized.replace(/_/g, ' ').split(' ').map(word => 
      word.charAt(0) + word.slice(1).toLowerCase()
    ).join(' ');
  };

  const getBookingTitle = (booking: Booking) => {
    if (booking.experience?.title) return booking.experience.title;
    if (booking.event?.title) return booking.event.title;
    return 'N/A';
  };

  const getBookingImage = (booking: Booking) => {
    if (booking.experience?.media?.[0]?.url) return booking.experience.media[0].url;
    if (booking.experience?.imageUrl) return booking.experience.imageUrl;
    if (booking.event?.thumbnailUrl) return booking.event.thumbnailUrl;
    if (booking.event?.imageUrl) return booking.event.imageUrl;
    return '/images/experiences/placeholder.jpg';
  };

  const calculateEarnings = (booking: Booking) => {
    const userRole = currentUser?.role;
    const userId = currentUser?.id;

    if (!userId) {
      return 0;
    }

    if (userRole === 'HOST') {
      if (booking.finance?.hostId === userId) {
        return booking.finance.hostPayoutAmount || 0;
      }
      const hostCommission = booking.commission?.find(c => c.userId === userId && c.roleLevel === 'HOST');
      return hostCommission ? hostCommission.commissionAmount : 0;
    } else if (userRole === 'ADMIN') {
      if (booking.finance) {
        return booking.finance.mimiRetainedAmount || 0;
      }
      const adminCommission = booking.commission?.find(c => c.roleLevel === 'ADMIN');
      return adminCommission ? adminCommission.commissionAmount : 0;
    } else if (userRole === 'COUNTRY_HEAD') {
      return 0;
    } else if (userRole === 'SUBLOCATION_PARTNER') {
      if (booking.finance?.locationHeadId === userId) {
        return booking.finance.locationHeadCommissionAmount || 0;
      }
      const locationPartnerCommission = booking.commission?.find(c =>
        c.userId === userId && ['LOCATION_HEAD', 'SUBLOCATION_PARTNER', 'LOCATION_PARTNER'].includes(c.roleLevel)
      );
      return locationPartnerCommission ? locationPartnerCommission.commissionAmount : 0;
    }

    return 0;
  };

  const filteredBookings = bookings.filter(
    (booking) => {
      const matchesSearch = getBookingTitle(booking).toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${booking.user?.firstName ?? ''} ${booking.user?.lastName ?? ''}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (booking.user?.email ?? '').toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (activeTab === 'cancellation_requests') {
        return booking.cancellationRequested === true;
      }

      if (activeTab === 'cancelled') {
        return booking.status === 'CANCELLED';
      }

      return true;
    }
  );

  const handleStatusChange = async (bookingId: string, newStatus: string, rejectionReason?: string, cancellationReason?: string) => {
    try {
      const body: any = { status: newStatus.toUpperCase() };
      if (rejectionReason !== undefined) body.rejectionReason = rejectionReason;
      if (cancellationReason !== undefined) body.cancellationReason = cancellationReason;

      const response = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        // Optimistic update
        setBookings(prevBookings =>
          prevBookings.map(booking => {
            if (booking.id === bookingId) {
              const appStatus = newStatus.toUpperCase();
              if (appStatus === 'CANCELLATION_REQUESTED') {
                return { ...booking, cancellationRequested: true };
              } else if (appStatus === 'CANCELLED') {
                return { ...booking, status: 'CANCELLED', cancellationRequested: false };
              } else {
                // If rejecting (rejectionReason present), clear flag
                if (rejectionReason !== undefined) {
                  return { ...booking, status: appStatus as BookingStatus, cancellationRequested: false };
                }
                return { ...booking, status: appStatus as BookingStatus };
              }
            }
            return booking;
          })
        );
        setMessage({ type: 'success', text: `Booking status updated to ${newStatus.toUpperCase()}` });

        // Refresh from server to ensure data consistency (especially for appended notes)
        fetchBookings();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: `Failed to update status: ${error.error}` });
      }
    } catch (error) {
      console.error('Error updating booking status:', error);
      setMessage({ type: 'error', text: 'Failed to update booking status' });
    }
  };

  const handlePaymentStatusChange = async (bookingId: string, newStatus: string) => {
    try {
      // Find the booking to get the payment ID
      const booking = bookings.find(b => b.id === bookingId);
      if (!booking?.payment?.id) {
        setMessage({ type: 'error', text: 'No payment found for this booking' });
        return;
      }

      const response = await fetch(`/api/admin/payments/${booking.payment.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Update the local state
        setBookings(prevBookings =>
          prevBookings.map(booking =>
            booking.id === bookingId && booking.payment
              ? {
                ...booking,
                payment: {
                  ...booking.payment,
                  id: booking.payment.id,
                  amount: booking.payment.amount,
                  status: newStatus,
                },
              }
              : booking
          )
        );
        setMessage({ type: 'success', text: `Payment status updated to ${newStatus}` });
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: `Failed to update payment status: ${error.error}` });
      }
    } catch (error) {
      console.error('Error updating payment status:', error);
      setMessage({ type: 'error', text: 'Failed to update payment status' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Bookings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and track all bookings ({bookings.length} total)
          </p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-md ${message.type === 'success'
          ? 'bg-green-50 text-green-800 border border-green-200'
          : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
          {message.text}
          <button
            onClick={() => setMessage(null)}
            className="float-right text-gray-500 hover:text-gray-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6">
        <nav className="relative grid w-full grid-cols-3 rounded-xl bg-gray-100 p-1" aria-label="Tabs">
          {/* Sliding active background */}
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-1/3 rounded-lg bg-white shadow-sm transition-transform duration-200 ease-out"
            style={{ transform: `translateX(${activeTabIndex * 100}%)` }}
          />

          <button
            onClick={() => setActiveTab('all')}
            className={`${activeTab === 'all' ? 'text-indigo-600' : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm`}
          >
            All
          </button>

          <button
            onClick={() => setActiveTab('cancellation_requests')}
            className={`${activeTab === 'cancellation_requests' ? 'text-indigo-600' : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 sm:px-3 sm:text-sm sm:gap-2`}
          >
            Requests
            {bookings.some(b => b.cancellationRequested) && (
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('cancelled')}
            className={`${activeTab === 'cancelled' ? 'text-indigo-600' : 'text-gray-600 hover:text-gray-900'
              } relative z-10 w-full rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm`}
          >
            Cancelled
          </button>
        </nav>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-3 border-2 border-gray-200 rounded-lg leading-5 bg-white placeholder-gray-400 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all"
          placeholder="Search by experience, customer, or email..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>
      <div className="bg-white shadow-sm border border-gray-200 overflow-hidden rounded-xl">
        <div className="overflow-hidden">
          {/* Mobile & Tablet card list */}
          <div className="lg:hidden">
            {filteredBookings.length === 0 ? (
              <div className="px-4 py-10 text-center text-gray-500">
                No bookings found
              </div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {filteredBookings.map((booking) => (
                  <li key={booking.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 h-12 w-12">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className="h-12 w-12 rounded-lg object-cover ring-1 ring-gray-200"
                          src={getBookingImage(booking)}
                          alt={getBookingTitle(booking)}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/images/experiences/placeholder.jpg";
                          }}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">
                              {getBookingTitle(booking)}
                            </div>
                            <div className="mt-1 text-sm text-gray-600 truncate">
                              {booking.user?.firstName} {booking.user?.lastName}
                              <span className="text-gray-400"> · </span>
                              <span className="text-gray-500">{booking.user?.email}</span>
                            </div>
                            {booking.user?.phone && (
                              <div className="mt-0.5 text-xs text-gray-500">
                                📞 {booking.user.phone}
                              </div>
                            )}
                            <div className="mt-1 text-xs text-gray-500">
                              {formatDate(booking.date)} • {booking.time} • {booking.participants} {booking.participants === 1 ? 'guest' : 'guests'}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                                {CURRENCY_SYMBOL}{booking.totalPrice ?? booking.payment?.amount ?? 0}
                              </span>
                              <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                Earnings: {CURRENCY_SYMBOL}{calculateEarnings(booking).toFixed(2)}
                              </span>

                              {booking.cancellationRequested ? (
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                                  Cancellation requested
                                </span>
                              ) : (
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${booking.status === "CONFIRMED"
                                  ? "bg-green-100 text-green-800"
                                  : booking.status === "CANCELLED"
                                    ? "bg-red-100 text-red-800"
                                    : booking.status === "COMPLETED"
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-yellow-100 text-yellow-800"
                                  }`}>
                                  {booking.status}
                                </span>
                              )}

                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${normalizePaymentStatus(booking.payment?.status) === "PAID"
                                ? "bg-green-100 text-green-800"
                                : normalizePaymentStatus(booking.payment?.status) === "REFUNDED"
                                  ? "bg-red-100 text-red-800"
                                  : booking.payment
                                    ? "bg-yellow-100 text-yellow-800"
                                    : "bg-gray-100 text-gray-700"
                                }`}>
                                {booking.payment ? getPaymentStatusDisplay(booking.payment.status) : 'No payment'}
                              </span>
                            </div>

                            {/* Mobile actions: allow changing status/payment like web */}
                            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {/* Status dropdown (hidden when cancellation is requested) */}
                              {!booking.cancellationRequested && (
                                <select
                                  value={booking.status}
                                  onChange={(e) => handleStatusChange(booking.id, e.target.value)}
                                  className={`w-full text-xs rounded-lg px-3 py-2 font-semibold border-2 cursor-pointer transition-all ${booking.status === "CONFIRMED"
                                    ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                    : booking.status === "CANCELLED"
                                      ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                      : booking.status === "COMPLETED"
                                        ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                        : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                                    }`}
                                >
                                  <option value="PENDING">Pending</option>
                                  <option value="CONFIRMED">Confirmed</option>
                                  <option value="COMPLETED">Completed</option>
                                  <option value="CANCELLED">Cancelled</option>
                                </select>
                              )}

                              {/* Payment dropdown/badge */}
                              {booking.payment ? (
                                canProcessRefund ? (
                                  normalizePaymentStatus(booking.payment.status) === "PENDING" ? (
                                    <span className="inline-flex w-full items-center justify-center px-3 py-2 rounded-lg text-xs font-semibold border-2 bg-gray-50 text-gray-500 border-gray-200">
                                      --
                                    </span>
                                  ) : (
                                  <select
                                    value={normalizePaymentStatus(booking.payment.status)}
                                    onChange={(e) => handlePaymentStatusChange(booking.id, e.target.value)}
                                    className={`w-full text-xs rounded-lg px-3 py-2 font-semibold border-2 cursor-pointer transition-all ${normalizePaymentStatus(booking.payment.status) === "PAID"
                                      ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                      : normalizePaymentStatus(booking.payment.status) === "REFUNDED"
                                        ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                        : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                                      }`}
                                  >
                                    <option value="PAID_ADVANCE">Paid Advance</option>
                                    <option value="PAID">Paid</option>
                                    <option value="REFUNDED">Refunded</option>
                                  </select>
                                  )
                                ) : (
                                  <div className="w-full">
                                    <span className={`inline-flex w-full items-center justify-center px-3 py-2 rounded-lg text-xs font-semibold border-2 ${normalizePaymentStatus(booking.payment.status) === "PAID"
                                      ? "bg-green-50 text-green-700 border-green-200"
                                      : normalizePaymentStatus(booking.payment.status) === "REFUNDED"
                                        ? "bg-red-50 text-red-700 border-red-200"
                                        : normalizePaymentStatus(booking.payment.status) === "PENDING"
                                          ? "bg-gray-50 text-gray-500 border-gray-200"
                                          : "bg-yellow-50 text-yellow-700 border-yellow-200"
                                      }`}>
                                      {getPaymentStatusDisplay(booking.payment.status)}
                                    </span>
                                  </div>
                                )
                              ) : (
                                <div className="w-full">
                                  <span className="inline-flex w-full items-center justify-center px-3 py-2 rounded-lg text-xs font-semibold bg-gray-100 text-gray-600 border-2 border-gray-200">
                                    No Payment
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <button
                              onClick={() => {
                                setSelectedBooking(booking);
                                setIsModalOpen(true);
                              }}
                              className="inline-flex items-center rounded-md border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                            >
                              View
                            </button>

                            {booking.cancellationRequested ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => setActionModal({ open: true, bookingId: booking.id, type: 'APPROVE', reason: '' })}
                                  className="inline-flex items-center justify-center rounded-md border border-green-200 bg-green-50 p-2 text-green-700 hover:bg-green-100"
                                  title="Approve Cancellation"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => setActionModal({ open: true, bookingId: booking.id, type: 'REJECT', reason: '' })}
                                  className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100"
                                  title="Reject Request"
                                >
                                  <XCircle className="h-4 w-4" />
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="w-80 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Experience
                </th>
                <th className="w-56 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Customer
                </th>
                <th className="w-40 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Date & Guests
                </th>
                <th className="w-32 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Phone
                </th>
                <th className="w-28 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Amount
                </th>
                <th className="w-28 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Earnings
                </th>
                <th className="w-40 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Status
                </th>
                <th className="w-40 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Payment
                </th>
                <th className="w-32 px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Search className="h-12 w-12 text-gray-400 mb-3" />
                      <p className="text-gray-500 text-lg font-medium">No bookings found</p>
                      <p className="text-gray-400 text-sm mt-1">
                        {searchQuery ? 'Try adjusting your search terms' : 'Bookings will appear here once customers make reservations'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 flex-shrink-0">
                          <img
                            className="h-12 w-12 rounded-lg object-cover ring-1 ring-gray-200"
                            src={getBookingImage(booking)}
                            alt={getBookingTitle(booking)}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/images/experiences/placeholder.jpg";
                            }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-gray-900 break-words">
                            {getBookingTitle(booking)}
                          </div>
                          {booking.experience?.location && (
                            <div className="text-xs text-gray-500 truncate flex items-center mt-0.5">
                              <span className="inline-block w-1 h-1 rounded-full bg-gray-400 mr-1.5"></span>
                              {booking.experience.location}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm font-medium text-gray-900 break-words">
                        {booking.user?.firstName} {booking.user?.lastName}
                      </div>
                      <div className="text-xs text-gray-500 break-all" title={booking.user?.email}>
                        {booking.user?.email}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {formatDate(booking.date)}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {booking.time} • {booking.participants} {booking.participants === 1 ? 'guest' : 'guests'}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-900">
                        {booking.user?.phone || '--'}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-900">
                        {CURRENCY_SYMBOL}{booking.totalPrice ?? booking.payment?.amount ?? 0}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-green-600">
                        {CURRENCY_SYMBOL}{calculateEarnings(booking).toFixed(2)}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">{booking.cancellationRequested ? (
                        <div className="flex items-center gap-2">
                          {(booking.cancellationReason || booking.userCancellationReason) && (
                            <div className="group relative">
                              <span className="cursor-help text-red-500 hover:text-red-700">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </span>
                              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 bg-gray-900 text-white text-xs rounded py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none text-left shadow-lg">
                                {booking.userCancellationReason && (
                                  <div className="mb-1">
                                    <span className="font-bold text-gray-300">User Reason:</span> {booking.userCancellationReason}
                                  </div>
                                )}
                                {booking.cancellationReason && (
                                  <div>
                                    <span className="font-bold text-gray-300">Admin/Note:</span> {booking.cancellationReason}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          <button
                            onClick={() => setActionModal({ open: true, bookingId: booking.id, type: 'APPROVE', reason: '' })}
                            className="bg-green-100 text-green-700 p-1.5 rounded-lg hover:bg-green-200 border border-green-200 transition-colors"
                            title="Approve Cancellation"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setActionModal({ open: true, bookingId: booking.id, type: 'REJECT', reason: '' })}
                            className="bg-red-100 text-red-700 p-1.5 rounded-lg hover:bg-red-200 border border-red-200 transition-colors"
                            title="Reject Request"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <select
                            value={booking.status}
                            onChange={(e) => handleStatusChange(booking.id, e.target.value)}
                            className={`text-xs rounded-lg px-3 py-1.5 font-semibold w-full border-2 cursor-pointer transition-all ${booking.status === "CONFIRMED"
                              ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                              : booking.status === "CANCELLED"
                                ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                : booking.status === "COMPLETED"
                                  ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                  : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                              }`}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                          </select>
                          {(booking.cancellationReason || booking.userCancellationReason) && (
                            <div className="group relative">
                              <span className="cursor-help text-gray-400 hover:text-gray-600">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </span>
                              <div className="absolute bottom-full right-0 mb-2 w-64 bg-gray-900 text-white text-xs rounded py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none text-left shadow-lg">
                                {booking.userCancellationReason && (
                                  <div className="mb-1">
                                    <span className="font-bold text-gray-300">User Reason:</span> {booking.userCancellationReason}
                                  </div>
                                )}
                                {booking.cancellationReason && (
                                  <div>
                                    <span className="font-bold text-gray-300">Admin/Note:</span> {booking.cancellationReason}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {booking.payment ? (
                        canProcessRefund ? (
                          normalizePaymentStatus(booking.payment.status) === "PENDING" ? (
                            <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold border-2 bg-gray-50 text-gray-500 border-gray-200">
                              --
                            </span>
                          ) : (
                          <select
                            value={normalizePaymentStatus(booking.payment.status)}
                            onChange={(e) => handlePaymentStatusChange(booking.id, e.target.value)}
                            className={`text-xs rounded-lg px-3 py-1.5 font-semibold w-full border-2 cursor-pointer transition-all ${normalizePaymentStatus(booking.payment.status) === "PAID"
                              ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                              : normalizePaymentStatus(booking.payment.status) === "REFUNDED"
                                ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                              }`}
                          >
                            <option value="PAID_ADVANCE">Paid Advance</option>
                            <option value="PAID">Paid</option>
                            <option value="REFUNDED">Refunded</option>
                          </select>
                          )
                        ) : (
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border-2 ${normalizePaymentStatus(booking.payment.status) === "PAID"
                            ? "bg-green-50 text-green-700 border-green-200"
                            : normalizePaymentStatus(booking.payment.status) === "REFUNDED"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : normalizePaymentStatus(booking.payment.status) === "PENDING"
                                ? "bg-gray-50 text-gray-500 border-gray-200"
                                : "bg-yellow-50 text-yellow-700 border-yellow-200"
                            }`}>
                            {getPaymentStatusDisplay(booking.payment.status)}
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-600 border-2 border-gray-200">
                          No Payment
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => {
                          setSelectedBooking(booking);
                          setIsModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center p-2 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-200"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>
      {/* Booking Details Modal */}
      {isModalOpen && selectedBooking && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <h2 className="text-lg font-medium mb-4">Booking Details</h2>
            <div className="space-y-4">
              <div className="mb-4">
                <img
                  className="w-full h-48 object-cover rounded-lg"
                  src={getBookingImage(selectedBooking)}
                  alt={getBookingTitle(selectedBooking)}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/images/experiences/placeholder.jpg";
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">
                    {selectedBooking.experience ? 'Experience' : 'Event'}
                  </h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {getBookingTitle(selectedBooking)}
                  </p>
                  {selectedBooking.experience?.location && (
                    <p className="text-xs text-gray-500">
                      {selectedBooking.experience.location}
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Date & Time</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selectedBooking.date)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedBooking.time}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">
                    Customer
                  </h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedBooking.user?.firstName} {selectedBooking.user?.lastName}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedBooking.user?.email}
                  </p>
                  {selectedBooking.user?.phone && (
                    <p className="text-sm text-gray-500">
                      📞 {selectedBooking.user.phone}
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Participants</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedBooking.participants} {selectedBooking.participants === 1 ? 'guest' : 'guests'}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Amount</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {CURRENCY_SYMBOL}{selectedBooking.totalPrice ?? selectedBooking.payment?.amount ?? 0}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Earnings</h3>
                  <p className="mt-1 text-sm font-semibold text-green-600">
                    {CURRENCY_SYMBOL}{calculateEarnings(selectedBooking).toFixed(2)}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Booking Status</h3>
                  <p className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${selectedBooking.status === 'CONFIRMED'
                      ? 'bg-green-100 text-green-800'
                      : selectedBooking.status === 'CANCELLED'
                        ? 'bg-red-100 text-red-800'
                        : selectedBooking.status === 'COMPLETED'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                      {selectedBooking.status}
                    </span>
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Payment Status</h3>
                  <p className="mt-1">
                    {selectedBooking.payment ? (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${normalizePaymentStatus(selectedBooking.payment.status) === 'PAID'
                        ? 'bg-green-100 text-green-800'
                        : normalizePaymentStatus(selectedBooking.payment.status) === 'REFUNDED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                        }`}>
                        {getPaymentStatusDisplay(selectedBooking.payment.status)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        No Payment
                      </span>
                    )}
                  </p>
                </div>
                {(selectedBooking.userCancellationReason || selectedBooking.cancellationReason) && (
                  <div className="col-span-2 bg-red-50 p-4 rounded-lg border border-red-100">
                    <h3 className="text-sm font-bold text-red-800 mb-3 flex items-center">
                      <XCircle className="h-4 w-4 mr-1.5" />
                      Cancellation Details
                    </h3>
                    <div className="space-y-3">
                      {selectedBooking.userCancellationReason && (
                        <div>
                          <span className="text-xs font-bold text-red-600 uppercase tracking-wide">User Reason</span>
                          <p className="text-sm text-gray-800 mt-1 bg-white p-2 rounded border border-red-100">
                            {selectedBooking.userCancellationReason}
                          </p>
                        </div>
                      )}
                      {selectedBooking.cancellationReason && (
                        <div>
                          <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">Admin Note</span>
                          <p className="text-sm text-gray-800 mt-1 bg-white p-2 rounded border border-gray-200">
                            {selectedBooking.cancellationReason}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Booking ID</h3>
                  <p className="mt-1 text-xs text-gray-900 font-mono">
                    {selectedBooking.id}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-5 sm:mt-6">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Action Confirmation Modal */}
      {actionModal.open && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true" onClick={() => setActionModal({ ...actionModal, open: false })}>
              <div className="absolute inset-0 bg-gray-900 opacity-60 backdrop-blur-sm"></div>
            </div>

            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

            <div className={`inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full border ${actionModal.type === 'APPROVE' ? 'border-green-100' : 'border-red-100'}`}>
              <div className="bg-white px-8 pt-8 pb-6">
                <div className="sm:flex sm:items-start">
                  <div className={`mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full sm:mx-0 sm:h-12 sm:w-12 ${actionModal.type === 'APPROVE' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {actionModal.type === 'APPROVE' ? (
                      <CheckCircle className="h-6 w-6 text-green-600" />
                    ) : (
                      <XCircle className="h-6 w-6 text-red-600" />
                    )}
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-5 sm:text-left w-full">
                    <h3 className="text-xl font-bold text-gray-900">
                      {actionModal.type === 'APPROVE' ? 'Approve Cancellation' : 'Reject Request'}
                    </h3>
                    <div className="mt-4">
                      {actionModal.type === 'APPROVE' && (() => {
                        const booking = bookings.find(b => b.id === actionModal.bookingId);
                        if (booking?.userCancellationReason) {
                          return (
                            <div className="mb-4">
                              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                User's Reason
                              </label>
                              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm text-gray-700 italic">
                                "{booking.userCancellationReason}"
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                      <label htmlFor="actionReason" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        {actionModal.type === 'APPROVE' ? 'Optional Note' : 'Reason for Rejection'}
                      </label>
                      <textarea
                        id="actionReason"
                        rows={3}
                        className={`block w-full rounded-xl border-gray-300 shadow-sm sm:text-sm py-3 px-4 bg-gray-50 transition-all focus:bg-white resize-none focus:ring-2 ${actionModal.type === 'APPROVE' ? 'focus:border-green-500 focus:ring-green-500' : 'focus:border-red-500 focus:ring-red-500'}`}
                        placeholder={actionModal.type === 'APPROVE' ? 'Add a note...' : 'Explain why the request is rejected...'}
                        value={actionModal.reason}
                        onChange={(e) => setActionModal({ ...actionModal, reason: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-8 py-5 sm:flex sm:flex-row-reverse border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    if (actionModal.bookingId && actionModal.type) {
                      if (actionModal.type === 'APPROVE') {
                        handleStatusChange(actionModal.bookingId, 'CANCELLED', undefined, actionModal.reason);
                      } else {
                        const booking = bookings.find(b => b.id === actionModal.bookingId);
                        if (booking) {
                          handleStatusChange(actionModal.bookingId, booking.status, actionModal.reason);
                        }
                      }
                      setActionModal({ ...actionModal, open: false, reason: '' });
                    }
                  }}
                  className={`w-full inline-flex justify-center rounded-xl border border-transparent shadow-lg px-6 py-3 text-base font-medium text-white sm:ml-3 sm:w-auto sm:text-sm transition-all transform hover:-translate-y-0.5 ${actionModal.type === 'APPROVE' ? 'bg-green-600 hover:bg-green-700 shadow-green-200' : 'bg-red-600 hover:bg-red-700 shadow-red-200'}`}
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setActionModal({ ...actionModal, open: false })}
                  className="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-200 shadow-sm px-6 py-3 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default withHostOrAdminAuth(BookingsPage);
