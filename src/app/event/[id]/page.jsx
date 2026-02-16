"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Heart } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import BookingBtn from "@/components/BookingBtn";
import { useToast } from "@/components/ToastContainer";

export default function EventDetailPage() {
  const params = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showBooking, setShowBooking] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [participants, setParticipants] = useState(1);
  // Save functionality states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const toast = useToast();

  // Fetch event data from API
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/events/${params.id}`);
console.log("response=>",response);
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Event not found");
          }
          throw new Error("Failed to fetch event");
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

  // Check authentication and saved status
  useEffect(() => {
    const checkAuthAndSavedStatus = async () => {
      try {
        // Check if user is authenticated
        const auth = localStorage.getItem("auth");
        const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
        if (!auth && !userCookie) {
          setIsAuthenticated(false);
          return;
        }
        setIsAuthenticated(true);

        // Check if event is saved
        if (params.id) {
          const res = await fetch("/api/account/saved-events");
          if (res.ok) {
            const saved = await res.json();
            const isEventSaved = saved.some((evt) => evt.id === parseInt(params.id));
            setIsSaved(isEventSaved);
          }
        }
      } catch (error) {
        console.error("Error checking saved status:", error);
      }
    };

    checkAuthAndSavedStatus();
  }, [params.id]);
console.log("events=>",event);

  // Format date and time, prefer dateRanges[0].start if present
  let eventDate, formattedDate, formattedTime;
  if (event) {
    let dateString = event.dateTime;
    if (event.dateRanges && Array.isArray(event.dateRanges) && event.dateRanges.length > 0 && event.dateRanges[0].start) {
      dateString = event.dateRanges[0].start;
    }
    eventDate = new Date(dateString);
    formattedDate = eventDate.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
    });
    formattedTime = eventDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const handleDirections = () => {
    const rawLink = Array.isArray(event?.locationLink)
      ? (event?.locationLink?.[0] || "")
      : (event?.locationLink || "");
    if (!rawLink) return;
    const normalized = /^https?:\/\//i.test(rawLink) ? rawLink : `https://${rawLink}`;
    window.open(normalized, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    document.body.style.overflow = showBooking ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showBooking]);

  // Toggle save functionality
  const toggleSave = async () => {
    // Check authentication - check both localStorage and cookie
    const auth = localStorage.getItem("auth");
    const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
    if (!auth && !userCookie) {
      window.location.href = "/auth/login?callbackUrl=" + encodeURIComponent(window.location.pathname);
      return;
    }

    try {
      if (!isSaved) {
        await fetch("/api/account/saved-events", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId: parseInt(params.id),
          }),
        });
      } else {
        await fetch("/api/account/saved-events", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId: parseInt(params.id),
          }),
        });
      }
      setIsSaved(!isSaved);
    } catch (error) {
      console.error("Error toggling save:", error);
    }
  };

  const getUserFromCookie = () => {
    try {
      const match = document.cookie.match(/(?:^|; )user=([^;]+)/);
      if (!match) return null;
      return JSON.parse(decodeURIComponent(match[1]));
    } catch (e) {
      return null;
    }
  };

  // Calculate advance percent from host commission or default to 15%
  const advancePercent = event?.host?.commissionPercentage ? (event.host.commissionPercentage / 100) : 0.15;
  // Calculate total price based on participants
  const totalPrice = event ? event.price * participants : 0;
  // Get available spots
  const availableSpots = event?.availableSpots || event?.maxParticipants || 0;
  // Get user for bookingData
  const user = typeof window !== 'undefined' ? getUserFromCookie() : null;

  if (loading) {
    return (
      <>
         <Navigation/>
         <div className="min-h-screen bg-white/90 pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
            {/* Left Content - 2/3 width */}
            <div className="lg:col-span-2">
              {/* Hero Section with Image */}
              <div className="relative mb-8">
                <div className="bg-gray-300 w-full h-[400px] rounded-2xl mb-4"></div>
                <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                </div>
              </div>
              {/* Event Title */}
              <div className="h-8 bg-gray-300 rounded mb-6 w-1/2"></div>
              {/* About Section */}
              <div className="mb-8">
                <div className="h-6 bg-gray-300 rounded mb-4 w-32"></div>
                <div className="h-4 bg-gray-200 rounded mb-2 w-full"></div>
                <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
              {/* Event Highlights */}
              <div className="mb-8">
                <div className="h-6 bg-gray-300 rounded mb-4 w-32"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                </div>
              </div>
              {/* Package Includes */}
              <div className="mb-8">
                <div className="h-6 bg-gray-300 rounded mb-4 w-32"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                </div>
              </div>
              {/* Price Banner */}
              <div className="mb-8 w-full h-20 bg-gray-100 rounded-lg flex items-center px-8">
                <div className="h-8 w-32 bg-gray-300 rounded mr-4"></div>
                <div className="h-8 w-8 bg-gray-200 rounded"></div>
              </div>
              {/* Event Guide */}
              <div className="mb-8">
                <div className="h-6 bg-gray-300 rounded mb-4 w-32"></div>
                <div className="flex gap-4">
                  <div className="w-40 h-20 bg-gray-100 rounded-lg"></div>
                  <div className="w-40 h-20 bg-gray-100 rounded-lg"></div>
                </div>
              </div>
              {/* Venue Section */}
              <div>
                <div className="h-6 bg-gray-300 rounded mb-4 w-32"></div>
                <div className="w-[469px] h-[128px] bg-gray-100 rounded-[10px]"></div>
              </div>
            </div>
            {/* Right Sidebar - Sticky */}
            <div className="hidden lg:block lg:col-span-1">
              <div className="sticky top-24">
                <div className="bg-white shadow-md border border-gray-200 w-[353px] h-[419px] p-4 flex flex-col justify-between rounded-[20px]">
                  <div>
                    <div className="h-4 bg-gray-200 rounded mb-2 w-1/2"></div>
                    <div className="h-8 bg-gray-300 rounded w-1/2 mb-4"></div>
                  </div>
                  <div>
                    <div className="h-6 bg-gray-300 rounded mb-3 w-3/4"></div>
                    <div className="space-y-3">
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                    </div>
                  </div>
                  <div className="h-10 bg-gray-300 rounded w-full mt-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto mt-2"></div>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-4">
                Event Not Found
              </h1>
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

  // Get all images (thumbnail + gallery)
  const getAllImages = () => {
    const images = [];
    
    // Add thumbnail first (preferred)
    if (event.thumbnailUrl) {
      images.push(event.thumbnailUrl);
    } else if (event.imageUrl) {
      images.push(event.imageUrl);
    }
    
    // Add gallery images (excluding thumbnail to avoid duplicates)
    if (event.gallery && Array.isArray(event.gallery)) {
      const galleryUrls = event.gallery
        .map(g => g.url)
        .filter(url => url && !images.includes(url)); // Avoid duplicates
      images.push(...galleryUrls);
    }
    
    return images;
  };

  const allImages = getAllImages();
  const currentImage = allImages[currentImageIndex] || "https://via.placeholder.com/1200x400";

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  const goToImage = (index) => {
    setCurrentImageIndex(index);
  };

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-white/90 pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Main Content Grid - Hero + Sticky Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Content - 2/3 width */}
            <div className="lg:col-span-2">
              {/* Hero Section with Image Gallery */}
              <div className="relative mb-8">
  <div
    className="relative overflow-hidden group"
    style={{
      width: "967px",
      height: "400px",
      borderRadius: "10px",
      opacity: 1,
      maxWidth: "100%",
    }}
  >
    <img
      src={currentImage}
      alt={event.title}
      className="w-full h-full object-fill transition-opacity duration-300 bg-white"
      onError={(e) => {
        e.target.src = "https://via.placeholder.com/1200x400";
      }}
    />

    {/* Navigation Arrows - only show if multiple images */}
    {allImages.length > 1 && (
      <>
        <button
          onClick={prevImage}
          className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          aria-label="Previous image"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button
          onClick={nextImage}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          aria-label="Next image"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </>
    )}

    {/* Image dots indicator - only show if multiple images */}
    {allImages.length > 1 && (
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-2">
        {allImages.map((_, index) => (
          <button
            key={index}
            onClick={() => goToImage(index)}
            className={`w-2 h-2 rounded-full transition-colors duration-200 ${
              index === currentImageIndex ? "bg-white" : "bg-white/60 hover:bg-white/80"
            }`}
            aria-label={`Go to image ${index + 1}`}
          />
        ))}
      </div>
    )}

    {/* Image counter */}
    {allImages.length > 1 && (
      <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
        {currentImageIndex + 1} / {allImages.length}
      </div>
    )}
  </div>

  {/* Thumbnail Gallery - (still commented, you can enable later if needed) */}
  {/* {allImages.length > 1 && (
    <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
      {allImages.map((image, index) => (
        <button
          key={index}
          onClick={() => goToImage(index)}
          className={`flex-shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
            index === currentImageIndex 
              ? "border-teal-500 ring-2 ring-teal-200" 
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <img
            src={image}
            alt={`Thumbnail ${index + 1}`}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src = "https://via.placeholder.com/80x64";
            }}
          />
        </button>
      ))}
    </div>
  )} */}
</div>

              <div className="mt-2 text-sm text-gray-600">
                Hosted by <span className="font-medium text-gray-900">{event.host?.name}</span>
              </div>
              <div className="flex items-center justify-between mb-6">
                <h1
                  className="text-gray-900"
                  style={{
                    fontFamily:
                      'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: "26px",
                    lineHeight: "100%",
                    letterSpacing: "0%",
                  }}
                >
                  {event.title}
                </h1>
                {isAuthenticated && (
                  <button
                    onClick={toggleSave}
                    className="rounded-full p-2 hover:bg-gray-100 transition-colors"
                    title={isSaved ? "Remove from saved" : "Save event"}
                  >
                    <Heart
                      size={24}
                      fill={isSaved ? '#e53e3e' : 'none'}
                      strokeWidth={2}
                      color={isSaved ? '#e53e3e' : '#666'}
                    />
                  </button>
                )}
              </div>

              {/* About Section */}
              <div className="mb-8">
                <h2
                  className="text-gray-900 mb-4"
                  style={{
                    fontFamily:
                      'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: "18px",
                    lineHeight: "100%",
                    letterSpacing: "0%",
                  }}
                >
                  About
                </h2>
                <p
                  className="text-gray-700"
                  style={{
                    fontFamily:
                      'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: "14px",
                    lineHeight: "22px",
                    letterSpacing: "0%",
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
                      fontFamily:
                        'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      fontWeight: 600,
                      fontSize: "18px",
                      lineHeight: "100%",
                      letterSpacing: "0%",
                    }}
                  >
                    Event Highlights
                  </h2>
                  <ul className="space-y-1">
                    {event.agenda.map((item, idx) => (
                      <li key={idx} className="flex items-start">
                        <div className="w-1.5 h-1.5 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                        <span
                          className="text-gray-700"
                          style={{
                            fontFamily:
                              'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                            fontWeight: 600,
                            fontSize: "14px",
                            lineHeight: "22px",
                            letterSpacing: "0%",
                          }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Package Includes - from API */}
              {event.includes && event.includes.length > 0 && (
                <div className="mb-8">
                  <h2
                    className="text-gray-900 mb-4"
                    style={{
                      fontFamily:
                        'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                      fontWeight: 600,
                      fontSize: "18px",
                      lineHeight: "100%",
                      letterSpacing: "0%",
                    }}
                  >
                    Package Includes
                  </h2>
                  <ul className="space-y-3">
                    {event.includes.map((item, idx) => (
                      <li key={idx} className="flex items-start">
                        <div className="w-2 h-2 bg-gray-900 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                        <span
                          className="text-gray-700"
                          style={{
                            fontFamily:
                              'Open Sans, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                            fontWeight: 600,
                            fontSize: "14px",
                            lineHeight: "22px",
                            letterSpacing: "0%",
                          }}
                        >
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Price Banner */}
              <div
                className="mb-8"
                style={{
                  width: "967px",
                  height: "80px",
                  padding: "16px",
                  gap: "20px",
                  opacity: 1,
                  borderRadius: "10px",
                  borderWidth: "1px",
                  borderStyle: "solid",
                  borderColor: "#327D81",
                  maxWidth: "100%",
                }}
              >
                <div className="flex items-center h-full">
                  <div className="flex items-end">
                    <span
                      style={{
                        fontFamily:
                          'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 700,
                        fontSize: "32px",
                        lineHeight: "100%",
                        letterSpacing: "0%",
                        color: "#327D81",
                      }}
                    >
                      ₹{event.price}
                    </span>
                    <span
                      style={{
                        fontFamily:
                          'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 400,
                        fontSize: "32px",
                        lineHeight: "100%",
                        letterSpacing: "0%",
                        color: "#327D81",
                      }}
                    >
                      /
                    </span>
                    <span
                      style={{
                        fontFamily:
                          'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                        fontWeight: 400,
                        fontSize: "20px",
                        lineHeight: "100%",
                        letterSpacing: "0%",
                        color: "#327D81",
                        marginLeft: "4px",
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
                    fontFamily:
                      'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: "18px",
                    lineHeight: "100%",
                    letterSpacing: "0%",
                  }}
                >
                  Event Guide
                </h2>
                <div className="flex gap-4">
                  <div
                    className="border rounded-lg pt-2 pb-2 pl-2 pr-2 flex items-center gap-2"
                    style={{ borderColor: "#AFAFAF" }}
                  >
                    <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="#13294B"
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
                      {event.duration || "0 Hours"}
                      </div>
                    </div>
                  </div>
                  <div
                    className="border rounded-lg pt-2 pb-2 pl-2 pr-2 flex items-center gap-3"
                    style={{ borderColor: "#AFAFAF" }}
                  >
                    <div className="w-10 h-10 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="#13294B"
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
                        {event.ageLimit}+ age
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
                    fontFamily:
                      'Poppins, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    fontWeight: 600,
                    fontSize: "18px",
                    lineHeight: "100%",
                    letterSpacing: "0%",
                  }}
                >
                  Venue
                </h2>
                <div
                  className="w-[469px] h-[128px] border rounded-[10px] pt-[16px] pb-3 pl-[16px] pr-[16px] opacity-100"
                  style={{ borderColor: "#AFAFAF" }}
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-1">
                      <div className="w-[38px] h-[40px] bg-[#F0F0F0] rounded-[10px] flex items-center justify-center flex-shrink-0 opacity-100">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="#13294B"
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
                          {event.venue}
                        </p>
                      </div>
                    </div>
                    <div>
                      <button
                        className="text-white text-sm font-medium hover:bg-blue-800 transition-colors"
                        style={{
                          width: "143px",
                          height: "38px",
                          borderRadius: "40px",
                          padding: "8px 20px",
                          backgroundColor: "#13294B",
                        }}
                        onClick={handleDirections}
                      >
                        Get Direction
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar - Sticky */}
         <div className="hidden lg:block lg:col-span-1">
  <div className="sticky top-24">
    <div className="bg-white shadow-md border border-gray-200 w-[353px] h-[419px] p-4 flex flex-col justify-between rounded-[20px]">
      {/* Price Section */}
      <div>
        <div className="text-gray-500 font-medium text-sm mb-1">
          Price Starting From
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-gray-400 text-2xl relative line-through">
            ₹999
          </span>
          <span className="text-[#0D686D] font-bold text-2xl">
            ₹{event.price}
          </span>
          <span className="text-[#0D686D] text-xl font-light">
            /Person
          </span>
        </div>
      </div>

      {/* Event Details */}
      <div>
        <h3 className="font-semibold text-gray-900 text-lg mb-3">
          {event.title}
        </h3>
        <div className="space-y-3">
          {/* Date */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
              <svg
                className="w-5 h-5 text-[#13294B]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <div className="font-medium text-gray-900 ">
                <span className="text-[#13294B] text-bold">{formattedDate}</span>
                {formattedTime && <>,<span className="text-[#13294B]"> {formattedTime}</span></>}
              </div>
              <div className="text-sm text-[#13294B]">
                {eventDate?.toLocaleDateString("en-US", {
                  weekday: "long",
                })}
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
              <svg
                className="w-5 h-5 text-[#13294B]"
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

            <div>
              <div className="font-medium text-[#13294B]">
                {event.location?.name || "Nishagandhi Auditorium"}
              </div>
              <div className="text-sm text-[#13294B]">
                {event.venue}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Participants Selector */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Number of Tickets
        </label>
        <select
          value={participants}
          onChange={(e) => setParticipants(Number(e.target.value))}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0D686D] focus:border-transparent"
          disabled={availableSpots === 0}
        >
          {availableSpots === 0 ? (
            <option value={0}>Sold Out</option>
          ) : (
            Array.from({ length: Math.min(availableSpots, 10) }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                {num} {num === 1 ? 'Ticket' : 'Tickets'}
              </option>
            ))
          )}
        </select>
        {availableSpots > 0 && availableSpots <= 5 && (
          <p className="text-xs text-orange-600 mt-1">
            Only {availableSpots} {availableSpots === 1 ? 'spot' : 'spots'} left!
          </p>
        )}
      </div>

      {/* Price Summary */}
      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-sm">
          <span>₹{event.price} × {participants} {participants === 1 ? 'ticket' : 'tickets'}</span>
          <span>₹{totalPrice.toLocaleString('en-IN')}</span>
        </div>
        <div className="h-px bg-gray-200"></div>
        <div className="flex justify-between font-semibold text-lg">
          <span>Total</span>
          <span>₹{totalPrice.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Get Tickets Button */}
      <BookingBtn
        amount={totalPrice}
        currency="INR"
        isDisabled={availableSpots === 0 || !user}
        advancePercent={advancePercent}
        paymentMethod={event?.paymentMethod || 'BOTH'}
        bookingData={{
          userId: user?.id,
          eventId: event.id,
          participants,
          date: event.dateTime,
          time: formattedTime || '',
          totalAmount: totalPrice,
          experienceName: event.title,
          customerName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
          customerEmail: user?.email || '',
          customerPhone: user?.phone || '',
        }}
      />

      {/* Cancellation */}
      <p className="text-sm text-gray-400 text-center mt-3">
        Free cancellation up to 24 hours before the tour
      </p>
    </div>
  </div>
</div>

          </div>
        </div>
      </div>

      {/* Mobile Sticky Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white shadow-[0_-2px_12px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center justify-between lg:hidden z-50">
        <div>
          <p className="text-xs text-gray-500">Price Starting From</p>
          <p className="text-lg font-bold text-[#327D81]">
            ₹{event.price}
            <span className="text-sm font-medium text-gray-700">/Person</span>
          </p>
        </div>
        <button
          onClick={() => setShowBooking(true)}
          className="bg-[#13294B] text-white px-6 py-2 rounded-full font-semibold"
        >
          Get Ticket
        </button>
      </div>

      {/* Mobile Booking Modal */}
      {showBooking && (
        <div className="fixed inset-0 bg-white z-50 flex flex-col lg:hidden">
          <div className="flex justify-end p-4">
            <button
              onClick={() => setShowBooking(false)}
              className="text-gray-500 hover:text-gray-700"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
          <div className="px-4 pb-0 flex-1 overflow-auto">
            <div className="w-full flex flex-col">
              {/* Price Section */}
              <div className="mb-6">
                <div className="text-sm text-gray-600 mb-1">Price Starting From</div>
                <div className="flex items-end gap-2">
                  <span className="text-lg text-gray-400 line-through">₹999</span>
                  <span className="text-2xl font-bold text-[#327d81]">₹{event.price}</span>
                  <span className="text-gray-600 text-sm">/Person</span>
                </div>
              </div>
              <hr className="border-gray-200 mb-6" />

              {/* Event Details */}
              <div>
                <h3 className="font-semibold text-gray-900 text-lg mb-3">{event.title}</h3>
                <div className="space-y-4">
                  {/* Date */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                      <svg className="w-5 h-5 text-[#13294B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5z" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">
                        <span className="text-[#13294B] text-bold">{formattedDate}</span>
                        {formattedTime && <>, <span className="text-[#13294B]">{formattedTime}</span></>}
                      </div>
                      <div className="text-sm text-[#13294B]">
                        {eventDate?.toLocaleDateString("en-US", { weekday: "long" })}
                      </div>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                      <svg className="w-5 h-5 text-[#13294B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-medium text-[#13294B]">{event.location?.name || "Nishagandhi Auditorium"}</div>
                      <div className="text-sm text-[#13294B]">{event.venue}</div>
                    </div>
                  </div>
                  {/* Event Guide (mobile) */}
                  <div className="mt-6">
                    <h2 className="text-gray-900 mb-3 font-semibold text-base">Event Guide</h2>
                    <div className="flex gap-4">
                      <div
                        className="border rounded-lg pt-2 pb-2 pl-2 pr-2 flex items-center gap-2"
                        style={{ borderColor: "#AFAFAF" }}
                      >
                        <div className="w-10 h-10 p-2 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                          <svg className="w-4 h-4" fill="none" stroke="#13294B" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="font-poppins font-semibold text-[16px] leading-[100%] tracking-normal text-gray-900">Duration</div>
                          <div className="font-poppins text-[12px] leading-[100%] tracking-normal text-gray-600">{event.duration || "0 Hours"}</div>
                        </div>
                      </div>
                      <div
                        className="border rounded-lg pt-2 pb-2 pl-2 pr-2 flex items-center gap-3"
                        style={{ borderColor: "#AFAFAF" }}
                      >
                        <div className="w-10 h-10 bg-[#F0F0F0] rounded-lg flex items-center justify-center opacity-100">
                          <svg className="w-4 h-4" fill="none" stroke="#13294B" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                          </svg>
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="font-poppins font-semibold text-[16px] leading-[100%] tracking-normal text-gray-900">Ticket</div>
                          <div className="font-poppins text-[12px] leading-[100%] tracking-normal text-gray-600">{event.ageLimit}+ age</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Participants Selector (mobile) */}
              <div className="mt-6 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Tickets
                </label>
                <select
                  value={participants}
                  onChange={(e) => setParticipants(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0D686D] focus:border-transparent"
                  disabled={availableSpots === 0}
                >
                  {availableSpots === 0 ? (
                    <option value={0}>Sold Out</option>
                  ) : (
                    Array.from({ length: Math.min(availableSpots, 10) }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? 'Ticket' : 'Tickets'}
                      </option>
                    ))
                  )}
                </select>
                {availableSpots > 0 && availableSpots <= 5 && (
                  <p className="text-xs text-orange-600 mt-1">
                    Only {availableSpots} {availableSpots === 1 ? 'spot' : 'spots'} left!
                  </p>
                )}
              </div>

              {/* Price Summary (mobile) */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span>₹{event.price} × {participants} {participants === 1 ? 'ticket' : 'tickets'}</span>
                  <span>₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="h-px bg-gray-200"></div>
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total</span>
                  <span>₹{totalPrice.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* CTA */}
              <BookingBtn
                amount={totalPrice}
                currency="INR"
                isDisabled={availableSpots === 0 || !user}
                advancePercent={advancePercent}
                paymentMethod={event?.paymentMethod || 'BOTH'}
                bookingData={{
                  userId: user?.id,
                  eventId: event.id,
                  participants,
                  date: event.dateTime,
                  time: formattedTime || '',
                  totalAmount: totalPrice,
                  experienceName: event.title,
                  customerName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
                  customerEmail: user?.email || '',
                  customerPhone: user?.phone || '',
                }}
              />
              <div className="text-xs text-gray-500 text-center mt-3 pb-[env(safe-area-inset-bottom)]">
                Free cancellation up to 24 hours before the tour
              </div>
            </div>
          </div>
        </div>
      )}
      <Footer />
    </>
  );
}
