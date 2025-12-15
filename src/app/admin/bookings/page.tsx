"use client";

import { useState, useEffect } from "react";
import withAuth, { withHostOrAdminAuth } from '@/components/withAuth';
import {
  Search,
  Calendar,
  User,
  CreditCard,
  CheckCircle,
  XCircle,
} from "lucide-react";

type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
type PaymentStatus = "PENDING" | "PAID" | "REFUNDED" | "pending" | "paid" | "refunded";

interface BookingUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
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

interface Booking {
  id: string;
  userId: string;
  experienceId?: string;
  eventId?: number;
  date: string;
  time: string;
  participants: number;
  status: BookingStatus;
  totalPrice?: number;
  createdAt: string;
  updatedAt: string;
  user: BookingUser;
  experience?: BookingExperience;
  event?: BookingEvent;
  payment?: BookingPayment;
}

function BookingsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string; locationCountryId?: string; locationIds?: string[] } | null>(null);

  // Get current user from cookie
  useEffect(() => {
    try {
      const raw = document.cookie.split('; ').find(c => c.startsWith('user='));
      if (raw) {
        const val = raw.split('=')[1];
        const userObj = JSON.parse(decodeURIComponent(val));
        setCurrentUser({
          id: userObj.id,
          role: userObj.role,
          locationCountryId: userObj.locationCountryId,
          locationIds: userObj.locationIds || []
        });
      }
    } catch (error) {
      console.error('Error parsing user cookie:', error);
    }
  }, []);

  // Permission helpers
  const canProcessRefund = currentUser?.role === 'ADMIN' || currentUser?.role === 'COUNTRY_HEAD' || currentUser?.role === 'SUBLOCATION_PARTNER';
  const canConfirmCancel = true; // All roles can confirm/cancel
  const isHost = currentUser?.role === 'HOST';

  useEffect(() => {
    const fetchBookings = async () => {
      try {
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
    };
    fetchBookings();
  }, []);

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
    if (!status) return 'PENDING';
    return status.toUpperCase();
  };

  const getPaymentStatusDisplay = (status: string | undefined): string => {
    const normalized = normalizePaymentStatus(status);
    return normalized.charAt(0) + normalized.slice(1).toLowerCase();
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

  const filteredBookings = bookings.filter(
    (booking) =>
      getBookingTitle(booking).toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${booking.user?.firstName ?? ''} ${booking.user?.lastName ?? ''}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (booking.user?.email ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStatusChange = async (bookingId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus.toUpperCase() }),
      });

      if (response.ok) {
        // Update the local state
        setBookings(prevBookings =>
          prevBookings.map(booking =>
            booking.id === bookingId
              ? { ...booking, status: newStatus.toUpperCase() as BookingStatus }
              : booking
          )
        );
        setMessage({ type: 'success', text: `Booking status updated to ${newStatus.toUpperCase()}` });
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Bookings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and track all bookings ({bookings.length} total)
          </p>
        </div>
      </div>
      
      {message && (
        <div className={`p-4 rounded-md ${
          message.type === 'success' 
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
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
          <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
            <tr>
              <th className="w-1/4 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Experience
              </th>
              <th className="w-1/6 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Customer
              </th>
              <th className="w-32 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Date & Guests
              </th>
              <th className="w-20 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Amount
              </th>
              <th className="w-40 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Status
              </th>
              <th className="w-40 px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Payment
              </th>
              <th className="w-28 px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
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
                      <div className="text-sm font-semibold text-gray-900 truncate">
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
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {booking.user?.firstName} {booking.user?.lastName}
                  </div>
                  <div className="text-xs text-gray-500 truncate" title={booking.user?.email}>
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
                <td className="px-4 py-4 whitespace-nowrap">
                  <div className="text-sm font-bold text-gray-900">
                    ${booking.totalPrice ?? booking.payment?.amount ?? 0}
                  </div>
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <select
                    value={booking.status}
                    onChange={(e) => handleStatusChange(booking.id, e.target.value)}
                    className={`text-xs rounded-lg px-3 py-1.5 font-semibold w-full border-2 cursor-pointer transition-all ${
                      booking.status === "CONFIRMED"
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
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  {booking.payment ? (
                    canProcessRefund ? (
                      <select
                        value={normalizePaymentStatus(booking.payment.status)}
                        onChange={(e) => handlePaymentStatusChange(booking.id, e.target.value)}
                        className={`text-xs rounded-lg px-3 py-1.5 font-semibold w-full border-2 cursor-pointer transition-all ${
                          normalizePaymentStatus(booking.payment.status) === "PAID"
                            ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                            : normalizePaymentStatus(booking.payment.status) === "REFUNDED"
                            ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                            : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                        }`}
                      >
                        <option value="PENDING">Pending</option>
                        <option value="PAID">Paid</option>
                        <option value="REFUNDED">Refunded</option>
                      </select>
                    ) : (
                      <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border-2 ${
                        normalizePaymentStatus(booking.payment.status) === "PAID"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : normalizePaymentStatus(booking.payment.status) === "REFUNDED"
                          ? "bg-red-50 text-red-700 border-red-200"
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
                    className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors border border-indigo-200"
                  >
                    View Details
                  </button>
                </td>
              </tr>
              ))
            )}
          </tbody>
        </table>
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
                    ${selectedBooking.totalPrice ?? selectedBooking.payment?.amount ?? 0}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Booking Status</h3>
                  <p className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedBooking.status === 'CONFIRMED'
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
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        normalizePaymentStatus(selectedBooking.payment.status) === 'PAID'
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
    </div>
  );
}

export default withHostOrAdminAuth(BookingsPage);