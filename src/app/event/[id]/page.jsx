'use client';

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

export default function EventDetailPage() {
  const params = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
  let eventDate, formattedDate, formattedTime;
  if (event) {
    eventDate = new Date(event.dateTime);
    formattedDate = eventDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric'
    });
    formattedTime = eventDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  if (loading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gray-50 pt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="animate-pulse">
              <div className="bg-gray-300 h-96 rounded-2xl mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  <div className="h-8 bg-gray-300 rounded"></div>
                  <div className="h-4 bg-gray-300 rounded"></div>
                  <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-sm">
                  <div className="space-y-4">
                    <div className="h-6 bg-gray-300 rounded"></div>
                    <div className="h-10 bg-gray-300 rounded"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gray-50 pt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center py-12">
              <h1 className="text-2xl font-semibold text-gray-800 mb-4">Event Not Found</h1>
              <p className="text-gray-600 mb-6">{error}</p>
              <button 
                onClick={() => window.history.back()} 
                className="bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 transition-colors"
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!event) return null;

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-white/90 pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          {/* Main Content Grid - Hero + Sticky Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Content - 2/3 width */}
            <div className="lg:col-span-2">
              {/* Hero Section with Image */}
              <div className="relative mb-8">
                <div 
                  className="relative overflow-hidden"
                  style={{
                    width: '967px',
                    height: '517px',
                    borderRadius: '20px',
                    opacity: 1,
                    maxWidth: '100%'
                  }}
                >
                  <img
                    src={event.imageUrl || "https://via.placeholder.com/1200x400"}
                    alt={event.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = "https://via.placeholder.com/1200x400";
                    }}
                  />
                  {/* Image dots indicator */}
                  <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
                    <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                  </div>
                </div>
              </div>
              {/* Event Title */}
              <h1 
                className="text-gray-900 mb-6"
                style={{
                  fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  fontWeight: 600,
                  fontSize: '26px',
                  lineHeight: '100%',
                  letterSpacing: '0%'
                }}
              >
                {event.title}
              </h1>

              {/* About Section */}
              <div className="mb-8">
                <h2 
                  className="text-gray-900 mb-4"
                  style={{
                    fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: '18px',
                    lineHeight: '100%',
                    letterSpacing: '0%'
                  }}
                >
                  About
                </h2>
                <p 
                  className="text-gray-700"
                  style={{
                    fontFamily: 'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: '14px',
                    lineHeight: '22px',
                    letterSpacing: '0%'
                  }}
                >
                  {event.description}
                </p>
              </div>

              {/* Event Highlights */}
              {event.agenda && event.agenda.length > 0 && (
                <div className="mb-8">
                  <h2 
                    className="text-gray-900 mb-4"
                    style={{
                      fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      fontWeight: 600,
                      fontSize: '18px',
                      lineHeight: '100%',
                      letterSpacing: '0%'
                    }}
                  >
                    Event Highlights
                  </h2>
                  <ul className="space-y-3">
                    {event.agenda.map((item, idx) => (
                      <li key={idx} className="flex items-start">
                        <div className="w-2 h-2 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                        <span 
                          className="text-gray-700"
                          style={{
                            fontFamily: 'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                            fontWeight: 600,
                            fontSize: '14px',
                            lineHeight: '22px',
                            letterSpacing: '0%'
                          }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Package Includes - Mock data since it's not in schema */}
              <div className="mb-8">
                <h2 
                  className="text-gray-900 mb-4"
                  style={{
                    fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: '18px',
                    lineHeight: '100%',
                    letterSpacing: '0%'
                  }}
                >
                  Package Includes
                </h2>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                    <span 
                      className="text-gray-700"
                      style={{
                        fontFamily: 'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 600,
                        fontSize: '14px',
                        lineHeight: '22px',
                        letterSpacing: '0%'
                      }}
                    >
                      Professional event experience
                    </span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                    <span 
                      className="text-gray-700"
                      style={{
                        fontFamily: 'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 600,
                        fontSize: '14px',
                        lineHeight: '22px',
                        letterSpacing: '0%'
                      }}
                    >
                      Welcome refreshments
                    </span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                    <span 
                      className="text-gray-700"
                      style={{
                        fontFamily: 'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 600,
                        fontSize: '14px',
                        lineHeight: '22px',
                        letterSpacing: '0%'
                      }}
                    >
                      Event materials and resources
                    </span>
                  </li>
                  <li className="flex items-start">
                    <div className="w-2 h-2 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                    <span 
                      className="text-gray-700"
                      style={{
                        fontFamily: 'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 600,
                        fontSize: '14px',
                        lineHeight: '22px',
                        letterSpacing: '0%'
                      }}
                    >
                      Certificate of participation
                    </span>
                  </li>
                </ul>
              </div>

              {/* Price Banner */}
              <div 
                className="mb-8"
                style={{
                  width: '967px',
                  height: '80px',
                  padding: '16px',
                  gap: '20px',
                  opacity: 1,
                  borderRadius: '10px',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: '#327D81',
                  maxWidth: '100%'
                }}
              >
                <div className="flex items-center h-full">
                  <div className="flex items-end">
                    <span 
                      style={{
                        fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 700,
                        fontSize: '32px',
                        lineHeight: '100%',
                        letterSpacing: '0%',
                        color: '#327D81'
                      }}
                    >
                      ₹{event.price}
                    </span>
                    <span 
                      style={{
                        fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 400,
                        fontSize: '32px',
                        lineHeight: '100%',
                        letterSpacing: '0%',
                        color: '#327D81'
                      }}
                    >
                      /
                    </span>
                    <span 
                      style={{
                        fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 400,
                        fontSize: '20px',
                        lineHeight: '100%',
                        letterSpacing: '0%',
                        color: '#327D81',
                        marginLeft: '4px'
                      }}
                    >
                      Person
                    </span>
                  </div>
                </div>
              </div>

              {/* Event Guide */}
              <div className="mb-8">
                <h2 
                  className="text-gray-900 mb-4"
                  style={{
                    fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: '18px',
                    lineHeight: '100%',
                    letterSpacing: '0%'
                  }}
                >
                  Event Guide
                </h2>
                <div className="flex gap-4">
                  <div className="border rounded-lg pt-2 pb-2 pl-2 pr-2 flex items-center gap-2" style={{ borderColor: '#AFAFAF' }}>
                    <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                      <svg
                        className="w-4 h-4 text-gray-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="font-poppins font-semibold text-[16px] leading-[100%] tracking-normal text-gray-900">
                        Duration
                      </div>
                      <div className="font-poppins font-normal text-[12px] leading-[100%] tracking-normal text-gray-600">
                        4 hours
                      </div>
                    </div>
                  </div>
                  <div className="border rounded-lg pt-2 pb-2 pl-2 pr-2 flex items-center gap-3" style={{ borderColor: '#AFAFAF' }}>
                    <div className="w-10 h-10 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                      <svg
                        className="w-4 h-4 text-gray-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                        />
                      </svg>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="font-poppins font-semibold text-[16px] leading-[100%] tracking-normal text-gray-900">
                        Ticket
                      </div>
                      <div className="font-poppins font-normal text-[12px] leading-[100%] tracking-normal text-gray-600">
                        All Ages
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Venue Section */}
              <div>
                <h2 
                  className="text-gray-900 mb-4"
                  style={{
                    fontFamily: 'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: '18px',
                    lineHeight: '100%',
                    letterSpacing: '0%'
                  }}
                >
                  Venue
                </h2>
                <div className="w-[469px] h-[128px] border rounded-[10px] pt-[16px] pb-3 pl-[16px] pr-[16px] opacity-100" style={{ borderColor: '#AFAFAF' }}>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-1">
                      <div className="w-[38px] h-[40px] bg-[#F0F0F0] rounded-[10px] flex items-center justify-center flex-shrink-0 opacity-100">
                        <svg
                          className="w-4 h-4 text-gray-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-poppins font-semibold text-[16px] leading-[100%] tracking-normal text-[#13294B] mb-2">
                          {event.location?.name || "Nishagandhi Auditorium"}
                        </h3>
                        <p className="font-poppins font-normal text-[12px] leading-[100%] tracking-normal text-[#13294B]">
                          {event.location?.address || "Thiruvananthapuram"}
                        </p>
                      </div>
                    </div>
                    <div>
                      <button 
                        className="text-white text-sm font-medium hover:bg-blue-800 transition-colors"
                        style={{
                          width: '143px',
                          height: '38px',
                          borderRadius: '40px',
                          padding: '8px 20px',
                          backgroundColor: '#13294B'
                        }}
                      >
                        Get Direction
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar - Sticky */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <div 
                  className="bg-white shadow-sm border border-gray-200"
                  style={{
                    width: '353px',
                    height: '419px',
                    gap: '20px',
                    opacity: 1,
                    padding: '16px',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  {/* Price Section */}
                  <div className="mb-6">
                    <div 
                      className="text-gray-500 mb-1"
                      style={{
                        fontFamily: 'Open Sans, sans-serif',
                        fontWeight: 600,
                        fontSize: '14px',
                        lineHeight: '100%',
                        letterSpacing: '0%',
                        color: '#000000'
                      }}
                    >
                      Price Starting From
                    </div>
                    <div className="flex items-baseline">
                      <span 
                        className="mr-[10px] relative inline-block"
                        style={{
                          fontFamily: 'Open Sans, sans-serif',
                          fontWeight: 400,
                          fontSize: '34px',
                          lineHeight: '100%',
                          letterSpacing: '0%',
                          color: '#A3A3A3',
                          padding: '0 2px'
                        }}
                      >
                        ₹999
                        <span 
                          style={{
                            position: 'absolute',
                            left: '0',
                            top: '50%',
                            width: '100%',
                            height: '1px',
                            backgroundColor: '#A3A3A3',
                            transform: 'translateY(-50%)',
                            opacity: 0.7
                          }}
                        />
                      </span>
                      <span 
                        style={{
                          fontFamily: 'Open Sans, sans-serif',
                          fontWeight: 700,
                          fontSize: '34px',
                          lineHeight: '100%',
                          letterSpacing: '0%',
                          color: '#327D81' // text-teal-600 equivalent
                        }}
                      >
                        ₹{event.price}
                      </span>
                      <span 
                        style={{
                          fontFamily: 'Open Sans, sans-serif',
                          fontWeight: 300,
                          fontSize: '34px',
                          lineHeight: '100%',
                          letterSpacing: '0%',
                          color: '#327D81', // text-gray-600 equivalent
                          // marginLeft: '4px'
                        }}
                      >
                        /
                      </span>
                      <span 
                        style={{
                          fontFamily: 'Open Sans, sans-serif',
                          fontWeight: 300,
                          fontSize: '24px',
                          lineHeight: '100%',
                          letterSpacing: '0%',
                          color: '#327D81', // text-gray-600 equivalent
                          // marginLeft: '4px'
                        }}
                      >
                        Person
                      </span>
                    </div>
                  </div>

                  {/* Event Details */}
                  <div className="mb-6">
                    <h3 className="font-semibold text-gray-900 mb-3">
                      {event.title}
                    </h3>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <div>
                          <div className="font-medium text-gray-900">
                            {formattedDate}, {formattedTime}
                          </div>
                          <div className="text-sm text-gray-600">
                            {eventDate?.toLocaleDateString('en-US', { weekday: 'long' })}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <div>
                          <div className="font-medium text-gray-900">
                            {event.location?.name || 'Nishagandhi Auditorium'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {event.location?.address || 'Thiruvananthapuram'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Get Tickets Button */}
                  <button 
                    disabled={event.maxParticipants === 0}
                    className={`w-full py-3 rounded-lg text-white font-semibold transition-colors mb-4 ${
                      event.maxParticipants === 0
                        ? "bg-gray-300 cursor-not-allowed"
                        : "bg-blue-900 hover:bg-blue-800"
                    }`}
                  >
                    {event.maxParticipants === 0 ? 'Sold Out' : 'Get Tickets'}
                  </button>

                  {/* Cancellation Policy */}
                  <div className="text-center">
                    <p className="text-sm text-gray-500">
                      Free cancellation up to 24 hours before the tour
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}