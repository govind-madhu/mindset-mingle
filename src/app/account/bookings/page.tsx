'use client';

import { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Users, ChevronDown, ChevronUp } from 'lucide-react';

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState<{ upcoming: any[]; past: any[] }>({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedBookings, setExpandedBookings] = useState<Set<string>>(new Set());

  const toggleBookingExpansion = (bookingId: string) => {
    const newExpanded = new Set(expandedBookings);
    if (newExpanded.has(bookingId)) {
      newExpanded.delete(bookingId);
    } else {
      newExpanded.add(bookingId);
    }
    setExpandedBookings(newExpanded);
  };

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await fetch('/api/bookings');
        if (!res.ok) throw new Error('Failed to fetch bookings');
        const data = await res.json();
        
        console.log('[bookings-page] Fetched bookings:', data);
        console.log('[bookings-page] Current date:', new Date().toISOString());
        console.log('[bookings-page] Bookings data:', data.map((b: any) => ({ 
          id: b.id, 
          date: b.date, 
          title: b.experience?.title || b.event?.title,
          status: b.status 
        })));

        // Split into upcoming and past
        const now = new Date();
        now.setHours(0, 0, 0, 0); // Set to start of today for proper comparison
        
        const upcoming = data.filter((b: any) => {
          const bookingDate = new Date(b.date);
          bookingDate.setHours(0, 0, 0, 0);
          console.log('[bookings-page] Upcoming check:', { bookingDate: bookingDate.toDateString(), now: now.toDateString(), isUpcoming: bookingDate >= now });
          return bookingDate >= now;
        });
        
        const past = data.filter((b: any) => {
          const bookingDate = new Date(b.date);
          bookingDate.setHours(0, 0, 0, 0);
          console.log('[bookings-page] Past check:', { bookingDate: bookingDate.toDateString(), now: now.toDateString(), isPast: bookingDate < now });
          return bookingDate < now;
        });

        console.log('[bookings-page] Processed bookings:', { upcoming: upcoming.length, past: past.length });
        setBookings({ upcoming, past });
      } catch (err: any) {
        console.error('[bookings-page] Error:', err);
        setError(err.message || 'Error fetching bookings');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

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
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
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
        </nav>
      </div>

      {/* Bookings List */}
      <div className="mt-6 px-6 pb-8">
        {bookings[activeTab as keyof typeof bookings].length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings</h3>
            <p className="mt-1 text-sm text-gray-500">
              {activeTab === 'upcoming'
                ? "You don't have any upcoming bookings."
                : "You don't have any past bookings."}
            </p>
          </div>
        ) : (
          <div className="bg-white shadow-sm border border-gray-200 rounded-lg overflow-hidden">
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
                    Status
                  </th>
                  <th scope="col" className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider w-16">
                    {/* Expand */}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {bookings[activeTab as keyof typeof bookings].map((booking) => (
                  <>
                    <tr 
                      key={booking.id} 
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
                          className={`inline-flex px-3 py-1 text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                            booking.status
                          )}`}
                        >
                          {booking.status.charAt(0).toUpperCase() + booking.status.slice(1).toLowerCase()}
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
                        <td colSpan={4} className="px-0 py-0">
                          <div className="bg-gradient-to-r from-blue-50 to-gray-50 border-t border-blue-100">
                            <div className="px-6 py-6">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-4">
                                  <div>
                                    <dt className="text-sm font-medium text-gray-500 flex items-center">
                                      <MapPin className="mr-1.5 h-4 w-4 text-gray-400" />
                                      Location
                                    </dt>
                                    <dd className="mt-1 text-sm text-gray-900">
                                      {booking.experience?.location || booking.event?.location?.name || 'Location not specified'}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-sm font-medium text-gray-500 flex items-center">
                                      <Clock className="mr-1.5 h-4 w-4 text-gray-400" />
                                      Time
                                    </dt>
                                    <dd className="mt-1 text-sm text-gray-900">
                                      {booking.time || 'Time not specified'}
                                    </dd>
                                  </div>
                                </div>
                                <div className="space-y-4">
                                  <div>
                                    <dt className="text-sm font-medium text-gray-500 flex items-center">
                                      <Users className="mr-1.5 h-4 w-4 text-gray-400" />
                                      Participants
                                    </dt>
                                    <dd className="mt-1 text-sm text-gray-900">
                                      {booking.participants}
                                    </dd>
                                  </div>
                                  {booking.totalPrice && (
                                    <div>
                                      <dt className="text-sm font-medium text-gray-500">
                                        Total Price
                                      </dt>
                                      <dd className="mt-1 text-sm text-gray-900">
                                        ₹{booking.totalPrice}
                                      </dd>
                                    </div>
                                  )}
                                </div>
                                <div className="flex flex-col justify-center">
                                  <div className="space-y-2">
                                    {activeTab === 'upcoming' ? (
                                      <>
                                        <button
                                          type="button"
                                          className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                        >
                                          Reschedule
                                        </button>
                                        <button
                                          type="button"
                                          className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                        >
                                          Cancel Booking
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                        >
                                          View Details
                                        </button>
                                        <button
                                          type="button"
                                          className="w-full inline-flex justify-center items-center px-4 py-2 border border-blue-600 shadow-sm text-sm font-medium rounded-md text-blue-600 bg-white hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                        >
                                          Book Again
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
} 