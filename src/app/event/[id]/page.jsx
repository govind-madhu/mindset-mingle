'use client';

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";

export default function EventDetailPage() {
  const params = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [participants, setParticipants] = useState(1);
  const [selectedTime, setSelectedTime] = useState("10:00 AM");

  // Fetch event data from API
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/events/${params.id}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Event not found');
          }
          throw new Error('Failed to fetch event');
        }
        
        const data = await response.json();
        setEvent(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchEvent();
    }
  }, [params.id]);

  // Format date and time
  let eventDate, formattedDate, formattedTime, totalPrice;
  if (event) {
    eventDate = new Date(event.dateTime);
    formattedDate = eventDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    formattedTime = eventDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    totalPrice = event.price * participants;
  }

  return (
    <>
      <Navigation />
      {loading ? (
        <div className="bg-white px-3 sm:px-4 md:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 sm:gap-6">
            <div className="lg:col-span-3">
              <div className="bg-gray-200 rounded-lg mb-4 h-64 sm:h-80 md:h-96 animate-pulse"></div>
              <div className="space-y-4">
                <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
              </div>
            </div>
            <div className="lg:col-span-3">
              <div className="border rounded-lg p-6 shadow-md">
                <div className="space-y-4">
                  <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="bg-white px-3 sm:px-4 md:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
          <div className="text-center py-12">
            <h1 className="text-2xl font-semibold text-gray-800 mb-4">Event Not Found</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <button 
              onClick={() => window.history.back()} 
              className="bg-teal-500 text-white px-6 py-2 rounded-lg hover:bg-teal-600 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      ) : !event ? null : (
        <div className="bg-white px-3 sm:px-4 md:px-6 lg:px-8 py-6 max-w-7xl mx-auto pt-20">
          <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 sm:gap-6">
            {/* Left Content */}
            <div className="lg:col-span-3">
              {/* Image */}
              <img
                src={event.imageUrl || "https://via.placeholder.com/1200x500"}
                alt={event.title}
                className="w-full rounded-lg mb-4 h-64 sm:h-80 md:h-96 object-cover"
                onError={(e) => {
                  e.target.src = "https://via.placeholder.com/1200x500";
                }}
              />

              {/* Title & Date */}
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold mb-3">
                {event.title}
              </h1>
              <p className="text-sm sm:text-base text-gray-500 mb-6">
                📅 {formattedDate} · 🕒 {formattedTime} · 📍 {event.location?.name || 'Location TBD'}
              </p>

              {/* Description */}
              <p className="text-gray-700 text-sm sm:text-base lg:text-lg mb-6 leading-relaxed">
                {event.description}
              </p>

              {/* Agenda */}
              {event.agenda && event.agenda.length > 0 && (
                <>
                  <h2 className="text-lg sm:text-xl font-medium mb-3">Event Schedule</h2>
                  <ul className="mb-8 space-y-2">
                    {event.agenda.map((item, idx) => (
                      <li key={idx} className="flex gap-4 text-sm sm:text-base p-3 bg-gray-50 rounded-lg">
                        <span className="font-medium text-gray-800 w-24 flex-shrink-0">{idx + 1}.</span>
                        <span className="text-gray-700">{item}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {/* Host */}
              <div className="flex items-center gap-4 mt-8 p-4 bg-gray-50 rounded-lg">
                <img
                  src={event.host?.profilePicture || "https://via.placeholder.com/64x64"}
                  alt={event.host?.name || 'Host'}
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div>
                  <p className="font-medium text-gray-800 text-lg">{event.host?.name || 'Host TBD'}</p>
                  <p className="text-sm sm:text-base text-gray-500">{event.host?.bio || 'Event host'}</p>
                </div>
              </div>

              {/* Reviews */}
              {event.reviews && event.reviews.length > 0 ? (
                <div className="mt-8">
                  <h2 className="text-lg sm:text-xl font-medium mb-3">Reviews ({event.reviews.length})</h2>
                  <div className="space-y-4">
                    {event.reviews.map((review) => (
                      <div key={review.id} className="p-4 border rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex text-yellow-400">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className={i < review.rating ? 'text-yellow-400' : 'text-gray-300'}>
                                ★
                              </span>
                            ))}
                          </div>
                          <span className="text-sm text-gray-500">{review.user?.name || 'Anonymous'}</span>
                          <span className="text-xs text-gray-400">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-700">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-8">
                  <h2 className="text-lg sm:text-xl font-medium mb-3">Reviews</h2>
                  <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review this event!</p>
                </div>
              )}
            </div>

            {/* Right Sidebar */}
            <div className="border rounded-lg p-4 sm:p-6 lg:p-8 shadow-md sticky top-4 lg:col-span-3 w-full max-w-lg mx-auto lg:mx-0">
              {/* Header */}
              <h2 className="text-xl font-bold text-gray-800 mb-6">Book This Event</h2>

              {/* Price Display */}
              <div className="mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-gray-800">
                    {event.price === 0 ? 'Free' : `$${event.price}`}
                  </span>
                  <span className="text-sm text-gray-500">per person</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {event.availableSpots} spots available
                </p>
              </div>

              {/* Select Time */}
              {/* <div className="mb-6">
                <h3 className="font-semibold text-gray-800 text-base mb-3">Select Time</h3>
                <div className="grid grid-cols-3 gap-2">
                  {["10:00 AM", "1:00 PM", "4:00 PM"].map((time) => (
                    <div
                      key={time}
                      onClick={() => setSelectedTime(time)}
                      className={`border-2 rounded-lg p-2 text-center cursor-pointer transition-colors ${
                        selectedTime === time
                          ? "border-teal-500 bg-teal-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <span className={`font-medium ${
                        selectedTime === time ? "text-teal-600" : "text-gray-600"
                      }`}>
                        {time}
                      </span>
                    </div>
                  ))}
                </div>
              </div> */}

              {/* Participants */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 text-base mb-3">Participants</h3>
                <input
                  type="number"
                  min={1}
                  max={event.availableSpots}
                  value={participants}
                  onChange={(e) => setParticipants(Math.min(parseInt(e.target.value) || 1, event.availableSpots))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Maximum {event.availableSpots} participants
                </p>
              </div>

              {/* Total */}
              <div className="mb-6">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-gray-800 text-base">Total</h3>
                  <span className="font-bold text-xl text-gray-800">
                    {totalPrice === 0 ? 'Free' : `$${totalPrice.toFixed(2)}`}
                  </span>
                </div>
              </div>

              {/* Book Now Button */}
              <button 
                disabled={event.availableSpots === 0}
                className={`w-full py-3 rounded-lg text-base font-semibold transition-colors mb-6 ${
                  event.availableSpots === 0
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-teal-500 text-white hover:bg-teal-600"
                }`}
              >
                {event.availableSpots === 0 ? 'Sold Out' : 'Book Now'}
              </button>

              {/* What's Included */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 text-base mb-3">What's Included</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-teal-600 mt-0.5">•</span>
                    <span>Expert local guide</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-teal-600 mt-0.5">•</span>
                    <span>Meet local artists</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-teal-600 mt-0.5">•</span>
                    <span>Photo opportunities</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-teal-600 mt-0.5">•</span>
                    <span>Street art map and booklet</span>
                  </li>
                </ul>
              </div>

              {/* What's Not Included */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 text-base mb-3">What's Not Included</h3>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Transportation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Alcoholic drinks</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-500 mt-0.5">•</span>
                    <span>Gratuity</span>
                  </li>
                </ul>
              </div>

              {/* Cancellation Policy */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  Free cancellation up to 2 hours before the event
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
