'use client';

import { useState, useEffect } from 'react';
import { Calendar, MapPin, Clock, Users } from 'lucide-react';

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState<{ upcoming: any[]; past: any[] }>({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await fetch('/api/bookings');
        if (!res.ok) throw new Error('Failed to fetch bookings');
        const data = await res.json();
        console.log('Bookings fetched:', data);

        // Split into upcoming and past
        const now = new Date();
        const upcoming = data.filter((b: any) => new Date(b.date) >= now);
        const past = data.filter((b: any) => new Date(b.date) < now);

        setBookings({ upcoming, past });
      } catch (err: any) {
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
    switch (status) {
      case 'CONFIRMED':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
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
      <div className="mt-6">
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
          <div className="space-y-6">
            {bookings[activeTab as keyof typeof bookings].map((booking) => (
              <div
                key={booking.id}
                className="bg-white shadow overflow-hidden sm:rounded-lg"
              >
                <div className="px-4 py-5 sm:px-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      {booking.experience.title}
                    </h3>
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                        booking.status
                      )}`}
                    >
                      {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                    </span>
                  </div>
                </div>
                <div className="border-t border-gray-200 px-4 py-5 sm:px-6">
                  <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <MapPin className="mr-1.5 h-4 w-4 text-gray-400" />
                        Location
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900">{booking.experience.location}</dd>
                    </div>
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <Calendar className="mr-1.5 h-4 w-4 text-gray-400" />
                        Date
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900">{booking.date}</dd>
                    </div>
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <Clock className="mr-1.5 h-4 w-4 text-gray-400" />
                        Time
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900">{booking.time}</dd>
                    </div>
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-gray-500 flex items-center">
                        <Users className="mr-1.5 h-4 w-4 text-gray-400" />
                        Participants
                      </dt>
                      <dd className="mt-1 text-sm text-gray-900">{booking.participants}</dd>
                    </div>
                  </dl>
                </div>
                {activeTab === 'upcoming' && (
                  <div className="bg-gray-50 px-4 py-4 sm:px-6">
                    <div className="flex justify-end space-x-3">
                      <button
                        type="button"
                        className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
} 