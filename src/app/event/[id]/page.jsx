'use client';
import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";
import Location from "../../../assets/icons/location.png"
import Image from "next/image";
import { FaCalendarAlt, FaUserFriends, FaChevronDown, FaTimes } from "react-icons/fa";
import { Heart, MapPin, Star, CheckCircle2, X, Clock, Info, Check, Calendar } from "lucide-react";
import Footer from "@/components/Footer";
import BookingBtn from "@/components/BookingBtn";
import { motion, AnimatePresence } from "framer-motion";
import { CURRENCY_SYMBOL } from "@/lib/constants";

// Skeleton Loading Component
const EventDetailSkeleton = () => {
  return (
    <main className="px-2 py-4 sm:px-6 sm:py-8 pt-20 lg:pt-28 relative z-10 w-full max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-8 mb-8">
        <div className="flex-1 lg:max-w-[calc(100%-380px)]">
          <div className="relative mb-6 pt-[4rem]">
            <div className="flex gap-4 overflow-x-auto px-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl bg-gray-200 animate-pulse h-56 sm:h-64 w-48 sm:w-64 flex-shrink-0" />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-4 h-4 bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
          </div>
          <div className="h-8 w-3/4 bg-gray-200 animate-pulse rounded mb-2"></div>
          <div className="h-6 w-40 bg-gray-200 animate-pulse rounded mb-1"></div>
          <div className="space-y-2 mb-4">
            <div className="h-4 w-full bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-5/6 bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-4/5 bg-gray-200 animate-pulse rounded"></div>
          </div>
          <div className="h-6 w-32 bg-gray-200 animate-pulse rounded mb-1"></div>
          <div className="space-y-2 mb-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-4 w-3/4 bg-gray-200 animate-pulse rounded"></div>
            ))}
          </div>
          <div className="h-6 w-24 bg-gray-200 animate-pulse rounded mb-2"></div>
          <div className="space-y-4 mb-6">
            {[1, 2].map((i) => (
              <div key={i} className="border-2 border-gray-200 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <div className="h-6 w-40 bg-gray-200 animate-pulse rounded"></div>
                  <div className="h-6 w-20 bg-gray-200 animate-pulse rounded"></div>
                </div>
                <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-gray-100 p-4 rounded-xl">
              <div className="h-5 w-32 bg-gray-200 animate-pulse rounded mb-2"></div>
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-3 w-3/4 bg-gray-200 animate-pulse rounded"></div>
                ))}
              </div>
            </div>
            <div className="bg-gray-100 p-4 rounded-xl">
              <div className="h-5 w-28 bg-gray-200 animate-pulse rounded mb-2"></div>
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-3 w-3/4 bg-gray-200 animate-pulse rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="w-full lg:w-[350px] lg:flex-shrink-0">
          <div className="hidden lg:block border rounded-2xl p-6 shadow-md bg-white sticky top-24 h-fit">
            <div className="mb-4">
              <div className="h-4 w-32 bg-gray-200 animate-pulse rounded mb-2"></div>
              <div className="flex items-end gap-2">
                <div className="h-8 w-20 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-10 w-24 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-6 w-16 bg-gray-200 animate-pulse rounded"></div>
              </div>
            </div>
            <div className="h-px bg-gray-200 my-4"></div>
            <div className="h-6 w-32 bg-gray-200 animate-pulse rounded mb-4"></div>
            <div className="mb-4">
              <div className="h-4 w-24 bg-gray-200 animate-pulse rounded mb-1"></div>
              <div className="w-full h-12 bg-gray-200 animate-pulse rounded-xl"></div>
            </div>
            <div className="flex gap-2 mb-4">
              <div className="flex-1 h-10 bg-gray-200 animate-pulse rounded"></div>
              <div className="flex-1 h-10 bg-gray-200 animate-pulse rounded"></div>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-4 w-16 bg-gray-200 animate-pulse rounded"></div>
              </div>
              <div className="flex justify-between">
                <div className="h-4 w-24 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-4 w-8 bg-gray-200 animate-pulse rounded"></div>
              </div>
              <div className="h-px bg-gray-200 my-2"></div>
              <div className="flex justify-between">
                <div className="h-5 w-12 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-5 w-20 bg-gray-200 animate-pulse rounded"></div>
              </div>
            </div>
            <div className="w-full h-12 bg-gray-200 animate-pulse rounded-full mb-2"></div>
            <div className="h-3 w-48 bg-gray-200 animate-pulse rounded mx-auto"></div>
          </div>
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 bg-white shadow-lg px-4 py-3 flex items-center justify-between lg:hidden z-50">
        <div>
          <div className="h-3 w-24 bg-gray-200 animate-pulse rounded mb-1"></div>
          <div className="h-5 w-20 bg-gray-200 animate-pulse rounded"></div>
        </div>
        <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-full"></div>
      </div>
    </main>
  );
};

// Helper for INR formatting
function formatINR(amount) {
  if (amount === undefined || amount === null) return "";
  return `${CURRENCY_SYMBOL}${Number(amount).toLocaleString("en-IN")}`;
}

function PricePill({ amount, suffix = "/Person" }) {
  const isFree = Number(amount) === 0;
  if (isFree) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-black leading-none">
          ✓
        </span>
        <span className="text-emerald-800 text-sm font-black tracking-wide">Free Event</span>
        <span className="text-emerald-700/70 text-xs font-semibold">No payment required</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-start max-w-full bg-white">
      <span className="text-[#327D81] text-[28px] font-black leading-none">{formatINR(amount)}</span>
      <span className="text-[#327D81]/70 font-semibold text-[15px] ml-1 mt-1">{suffix}</span>
    </div>
  );
}

export default function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const imageStripRef = useRef(null);

  // UI states
  
  const [participants, setParticipants] = useState(1);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [participantsError, setParticipantsError] = useState("");
  const [activeIndex, setActiveIndex] = useState(1);

  // Derived data
  // packages removed
  const price = event?.price || 0;
  const remainingSpots = typeof event?.availableSpots === 'number'
    ? event.availableSpots
    : (typeof event?.maxParticipants === 'number' ? event.maxParticipants : 0);
  const isSoldOut = Number(remainingSpots) <= 0;
  
  const totalPrice = participants ? price * Number(participants) : 0;
  
  const getAllImages = () => {
    if (!event) return [];
    const images = [];
    if (event.thumbnailUrl) images.push(event.thumbnailUrl);
    else if (event.imageUrl && event.imageUrl !== "null") images.push(event.imageUrl);
    if (event.gallery && Array.isArray(event.gallery)) {
      const galleryUrls = event.gallery.map(g => g.url).filter(url => url && !images.includes(url));
      images.push(...galleryUrls);
    }
    return images.length > 0 ? images : ["/images/placeholders/Rectangle_1.png"];
  };
  const galleryImages = getAllImages();
  const eventOccurrences = event
    ? (
        Array.isArray(event.dateRanges) && event.dateRanges.length > 0
          ? event.dateRanges.map((range) => (typeof range === "string" ? range : range?.start)).filter(Boolean)
          : [event.dateTime].filter(Boolean)
      )
    : [];
  const selectedOccurrenceDate = selectedDate || eventOccurrences[0] || "";
  const selectedOccurrence = selectedOccurrenceDate ? new Date(selectedOccurrenceDate) : null;
  const hasUpcomingOccurrence = eventOccurrences.some((date) => new Date(date) >= new Date());
  const isPastDate = eventOccurrences.length > 0 ? !hasUpcomingOccurrence : false;
  const isSelectedDatePast = selectedOccurrence ? selectedOccurrence < new Date() : isPastDate;


  const scrollImages = (direction) => {
    if (!imageStripRef.current) return;
    const container = imageStripRef.current;
    
    let nextIndex;
    if (direction === 'left') {
      nextIndex = Math.max(0, activeIndex - 1);
    } else {
      nextIndex = Math.min(galleryImages.length - 1, activeIndex + 1);
    }
    
    setActiveIndex(nextIndex);
    
    // Smoothly scroll to the new active index
    const images = container.children;
    if (images[nextIndex]) {
      const target = images[nextIndex];
      // Fixed width calculation prevents jumping
      const targetWidth = target.offsetWidth;
      const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (targetWidth / 2);
      container.scrollTo({
        left: scrollPosition,
        behavior: 'smooth'
      });
    }
  };

  // Save functionality states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Image lightbox states
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  
  const getUserFromCookie = () => {
    try {
      if (typeof document === 'undefined') return null;
      const match = document.cookie.match(/(?:^|; )user=([^;]+)/);
      if (!match) return null;
      return JSON.parse(decodeURIComponent(match[1]));
    } catch (e) {
      return null;
    }
  };
  const user = getUserFromCookie();

  let eventDate, formattedDate, formattedTime;
  let locationString = "";
  let startDateString = "", endDateString = "", timeString = "";

  if (event) {
    locationString = [event.venue, event.locationName, event.location?.name].filter(Boolean)[0] || "";
    if (event.country?.name && locationString) {
      locationString += `, ${event.country.name}`;
    } else if (!locationString && event.country?.name) {
      locationString = event.country.name;
    }

    let startD = selectedOccurrenceDate || event.dateTime, endD = null;
    if (event.dateRanges && Array.isArray(event.dateRanges) && event.dateRanges.length === 1) {
      if (event.dateRanges[0].start) startD = event.dateRanges[0].start;
      if (event.dateRanges[0].end) endD = event.dateRanges[0].end;
    }
    if (startD) {
      eventDate = new Date(startD);
      formattedDate = eventDate.toLocaleDateString("en-US", { month: "long", day: "numeric" });
      formattedTime = eventDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

      startDateString = eventDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      timeString = eventDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    }
    
    if (endD && endD !== startD) {
      const d2 = new Date(endD);
      endDateString = d2.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
  }

  const platformCommissionPercent = Number(event?.host?.commissionPercentage || 20);
  const advancePercent = Number.isFinite(platformCommissionPercent) && platformCommissionPercent > 0
    ? platformCommissionPercent / 100
    : 0.2;

  const paymentMethod = 'FULL';
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    document.body.style.overflow = showBooking ? "hidden" : "";
    return () => (document.body.style.overflow = "");
  }, [showBooking]);

  // Keyboard navigation for image modal
  useEffect(() => {
    if (!showImageModal || !event) return;
    
    const images = event?.images?.length > 0
      ? event.images
      : (event?.imageUrl && event.imageUrl !== "null" ? [event.imageUrl] : ["/images/placeholders/Rectangle_1.png"]);
    
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowImageModal(false);
      } else if (e.key === 'ArrowLeft' && selectedImageIndex > 0) {
        setSelectedImageIndex(selectedImageIndex - 1);
      } else if (e.key === 'ArrowRight' && selectedImageIndex < images.length - 1) {
        setSelectedImageIndex(selectedImageIndex + 1);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showImageModal, selectedImageIndex, event]);

  // Fetch event details
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/events/${id}`)
      .then(res => res.json())
      .then(data => {
        setEvent(data);
        const occurrences = Array.isArray(data?.dateRanges) && data.dateRanges.length > 0
          ? data.dateRanges.map((range) => (typeof range === "string" ? range : range?.start)).filter(Boolean)
          : [data?.dateTime].filter(Boolean);
        const firstUpcoming = occurrences.find((date) => new Date(date) >= new Date());
        setSelectedDate(firstUpcoming || occurrences[0] || "");
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // Center initial image when event loads
  useEffect(() => {
    if (!event || !imageStripRef.current || galleryImages.length === 0) return;
    
    const timer = setTimeout(() => {
      const container = imageStripRef.current;
      if (!container || !container.children[activeIndex]) return;
      
      const target = container.children[activeIndex];
      const targetWidth = target.offsetWidth;
      const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (targetWidth / 2);
      
      container.scrollTo({
        left: scrollPosition,
        behavior: 'auto' // instant scroll on load
      });
    }, 100);
    
    return () => clearTimeout(timer);
  }, [event, galleryImages.length]);


  // Check authentication and saved status
  useEffect(() => {
    const checkAuthAndSavedStatus = async () => {
      try {
        const auth = localStorage.getItem("auth");
        const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
        if (!auth && !userCookie) {
          setIsAuthenticated(false);
          return;
        }
        setIsAuthenticated(true);

        if (id) {
          const res = await fetch("/api/account/saved-events");
          if (res.ok) {
            const saved = await res.json();
            const isEventSaved = saved.some((exp) => exp.id === id);
            setIsSaved(isEventSaved);
          }
        }
      } catch (error) {
        console.error("Error checking saved status:", error);
      }
    };
    checkAuthAndSavedStatus();
  }, [id]);



  // Add scroll listener to track active index
  useEffect(() => {
    const container = imageStripRef.current;
    if (!container) return;

    const handleScrollUpdate = () => {
      const containerCenter = container.scrollLeft + container.offsetWidth / 2;
      const children = Array.from(container.children);
      
      let closestIndex = 0;
      let minDistance = Infinity;

      children.forEach((child, index) => {
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const distance = Math.abs(containerCenter - childCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = index;
        }
      });

      if (closestIndex !== activeIndex) {
        setActiveIndex(closestIndex);
      }
    };

    container.addEventListener('scroll', handleScrollUpdate, { passive: true });
    return () => container.removeEventListener('scroll', handleScrollUpdate);
  }, [activeIndex]);

  // Auto-scroll logic every 3 seconds
  useEffect(() => {
    if (loading || !event || isHovering || showImageModal || galleryImages.length <= 1) return;

    const interval = setInterval(() => {
      const container = imageStripRef.current;
      if (!container) return;

      let nextIndex = activeIndex + 1;
      if (nextIndex >= galleryImages.length) {
        nextIndex = 0;
      }
      
      const images = container.children;
      if (images[nextIndex]) {
        const target = images[nextIndex];
        const targetWidth = target.offsetWidth;
        const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (targetWidth / 2);
        container.scrollTo({
          left: scrollPosition,
          behavior: 'smooth'
        });
        setActiveIndex(nextIndex);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [loading, event, isHovering, showImageModal, galleryImages.length, activeIndex]);

  // Toggle save functionality
  const toggleSave = async () => {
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
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: parseInt(id) }),
        });
      } else {
        await fetch("/api/account/saved-events", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: parseInt(id) }),
        });
      }
      setIsSaved(!isSaved);
    } catch (error) {
      console.error("Error toggling save:", error);
    }
  };



  return (
    <div className="min-h-screen bg-[#fafbfc] flex flex-col font-sans">
      <div className="relative z-50">
        <Navigation />
      </div>

      {loading ? (
        <EventDetailSkeleton />
      ) : !event ? (
        <div className="h-[80vh] flex flex-col items-center justify-center text-gray-400">
          <Info className="w-16 h-16 mb-4 opacity-50" />
          <h2 className="text-2xl font-semibold">Event not found.</h2>
        </div>
      ) : (
        <motion.main
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex-grow px-2 py-4 sm:px-6 sm:py-8 pt-20 lg:pt-28 relative z-10 w-full max-w-7xl mx-auto"
        >
          <div className="flex flex-col lg:flex-row gap-8 mb-8">
            {/* Left Column - Images and Content */}
            <div className="flex-1 lg:max-w-[calc(100%-380px)]">
              {/* Image strip */}
              <div className="relative mb-6 pt-[4rem]">
                <div 
                  className="flex gap-8 overflow-x-auto pb-12 scrollbar-hide scroll-smooth snap-x snap-mandatory py-10" 
                  ref={imageStripRef}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => setIsHovering(false)}
                  style={{ 
                    paddingLeft: 'calc(50% - 150px)', 
                    paddingRight: 'calc(50% - 150px)'
                  }}
                >
                  {galleryImages.map((img, i) => (
                    <div 
                      key={i} 
                      className={`rounded-[2rem] bg-gray-100 flex-shrink-0 overflow-hidden cursor-pointer shadow-lg transition-all duration-700 ease-in-out snap-center relative ${
                        "w-[300px] sm:w-[450px] md:w-[600px] h-[350px] sm:h-[450px] md:h-[550px]"
                      } ${
                        i === activeIndex 
                          ? "z-10 scale-110 opacity-100 shadow-2xl" 
                          : "z-0 scale-90 opacity-30 grayscale-[20%]"
                      }`}
                      onClick={() => {
                        if (i !== activeIndex) {
                          setActiveIndex(i);
                        } else {
                          setSelectedImageIndex(i);
                          setShowImageModal(true);
                        }
                      }}
                    >
                      <img
                        src={img || "/images/placeholders/Rectangle_1.png"}
                        alt={`Gallery ${i + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = "/images/placeholders/Rectangle_1.png"; }}
                      />
                    </div>
                  ))}
                </div>
              {galleryImages.length > 1 && (
                <div className="absolute inset-y-0 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <button
                    type="button"
                    onClick={() => scrollImages('left')}
                    className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 shadow border border-gray-200 flex items-center justify-center hover:bg-white"
                    aria-label="Previous images"
                  >
                    <FaChevronDown className="w-4 h-4 text-gray-700 rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollImages('right')}
                    className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 shadow border border-gray-200 flex items-center justify-center hover:bg-white"
                    aria-label="Next images"
                  >
                    <FaChevronDown className="w-4 h-4 text-gray-700 -rotate-90" />
                  </button>
                </div>
              )}
            </div>

              {/* Title Section */}
              <div className="mt-12 mb-8">
                <div className="flex flex-col gap-4 mb-6">
                  <div className="flex justify-between items-start gap-4">
                    <h1 className="text-2xl md:text-[28px] font-black text-[#111827] leading-tight tracking-tight">
                      {event.title}
                    </h1>
                    {isAuthenticated && (
                      <button
                        onClick={toggleSave}
                        className="flex-shrink-0 group flex items-center justify-center w-10 h-10 bg-white rounded-full shadow-sm hover:shadow-md border border-gray-100 transition-all duration-300"
                        title={isSaved ? "Remove from saved" : "Save event"}
                      >
                        <Heart
                          className={`w-5 h-5 transition-colors duration-300 ${isSaved ? "fill-red-500 text-red-500" : "text-gray-400 group-hover:text-red-400"}`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Location & Time Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    {event.host?.id && (
                      <a
                        href={`/hosts/${event.host.id}`}
                        className="group inline-flex max-w-full items-center gap-2 rounded-full border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#327D81]/40 hover:bg-[#EDFBFB]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#327D81] text-xs font-black text-white ring-2 ring-white">
                          {event.host.profilePicture ? (
                            <img
                              src={event.host.profilePicture}
                              alt={event.host.name || "Host"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            (event.host.name || "MM")
                              .split(" ")
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase())
                              .join("") || "MM"
                          )}
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-[#327D81]">
                            Meet your host
                          </span>
                          <span className="block max-w-[11rem] truncate text-sm font-extrabold text-gray-950 group-hover:text-[#327D81]">
                            {event.host.name || "Mindset Mingle Host"}
                          </span>
                        </span>
                      </a>
                    )}
                    {locationString && (
                      <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 text-gray-700 px-3 py-1.5 rounded-full text-[13px] font-semibold tracking-wide">
                        <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-[400px]">{locationString}</span>
                      </div>
                    )}
                    {startDateString && (
                      <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 text-gray-700 px-3 py-1.5 rounded-full text-[13px] font-semibold tracking-wide">
                        <Calendar className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="whitespace-nowrap">{startDateString}{endDateString && startDateString !== endDateString ? ` - ${endDateString}` : ""}</span>
                      </div>
                    )}
                    {timeString && (
                      <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 text-gray-700 px-3 py-1.5 rounded-full text-[13px] font-semibold tracking-wide">
                        <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="whitespace-nowrap">{timeString}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* About Section */}
                {(event.description) && (
                  <section className="mb-8">
                    <h2 className="text-lg font-bold text-gray-900 mb-3">About</h2>
                    <div className="text-gray-800 leading-relaxed text-[15px] font-semibold whitespace-pre-line">
                      {event.description}
                    </div>
                  </section>
                )}

                {event.reviews?.length > 0 && (
                  <section className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Guest Reviews</h3>
                    <p className="mb-4 text-sm text-gray-500">
                      {Number(event.avgRating || 0).toFixed(1)} average from {event.reviewCount || event.reviews.length} review{(event.reviewCount || event.reviews.length) === 1 ? "" : "s"}
                    </p>
                    <div className="grid gap-4 md:grid-cols-2">
                      {event.reviews.slice(0, 4).map((review) => (
                        <div key={review.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <p className="font-bold text-gray-900">{review.user?.name || "Guest"}</p>
                            <div className="flex items-center gap-0.5 text-amber-400">
                              {Array.from({ length: Number(review.rating || 0) }).map((_, index) => (
                                <Star key={index} className="h-4 w-4 fill-current" />
                              ))}
                            </div>
                          </div>
                          {review.comment && (
                            <p className="text-sm leading-6 text-gray-600">{review.comment}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Highlights Section */}
                {event?.agenda?.length > 0 && (
                  <section className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Event Highlights</h3>
                    <ul className="space-y-3 pl-1">
                      {event.agenda.map((h, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-gray-800 text-[15px] font-semibold">
                          <span className="shrink-0 mt-[7px] w-1.5 h-1.5 rounded-full bg-gray-600"></span>
                          <span className="leading-relaxed">{h}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Package Includes Section */}
                {event.includes?.length > 0 && (
                  <section className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Package Includes</h3>
                    <ul className="space-y-3 pl-1 mb-6">
                      {event.includes.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-gray-800 text-[15px] font-semibold">
                          <span className="shrink-0 mt-[7px] w-1.5 h-1.5 rounded-full bg-gray-600"></span>
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                    {/* Price Box */}
                    <div className="border border-[#327D81]/40 rounded-xl p-4 max-w-full bg-white">
                      <PricePill amount={event.price} suffix="/Person" />
                    </div>
                  </section>
                )}
                
                {/* Not Included Section (hidden if empty) */}
                {event.notIncluded?.length > 0 && (
                  <section className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Not Included</h3>
                    <ul className="space-y-3 pl-1 mb-6">
                      {event.notIncluded.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-gray-500 text-[15px] font-medium">
                          <span className="shrink-0 mt-[7px] w-1.5 h-1.5 rounded-full bg-red-400"></span>
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Event Guide */}
                {(event.duration || event.ageLimit != null || event.type) && (
                  <section className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Event Guide</h3>
                    <div className="flex flex-wrap gap-4">
                      {event.duration && (
                        <div className="flex items-center gap-3 border border-gray-200 rounded-xl p-3 pr-8 min-w-[140px] bg-white">
                          <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100">
                            <Clock className="w-5 h-5 text-gray-500" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">Duration</p>
                            <p className="text-[11px] font-semibold text-gray-500 mt-0.5">{event.duration}</p>
                          </div>
                        </div>
                      )}
                      {(event.ageLimit != null || event.type) && (
                        <div className="flex items-center gap-3 border border-gray-200 rounded-xl p-3 pr-8 min-w-[140px] bg-white">
                          <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 12h20"/><path d="M7 5v14"/><path d="M17 5v14"/></svg>
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">Ticket</p>
                            <p className="text-[11px] font-semibold text-gray-500 mt-0.5">{event.ageLimit ? `${event.ageLimit}+` : (event.type || "All Ages")}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {/* Venue */}
                {(event.venue || event.locationName || event.location?.name) && (
                  <section className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Venue</h3>
                    <div className="border border-gray-200 rounded-xl p-5 bg-white">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100">
                          <MapPin className="w-4 h-4 text-[#13294B]/70" />
                        </div>
                        <div className="pt-0.5">
                          <p className="text-sm font-bold text-[#13294B] leading-tight mb-1">{event.venue || event.locationName || event.location?.name}</p>
                          <p className="text-[11px] font-semibold text-gray-500">{event.location?.name || event.country?.name || "Location"}</p>
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            </div>

            {/* Right Column - Booking Card */}
            <div className="w-full lg:w-[350px] lg:flex-shrink-0 mt-6 lg:mt-0 relative">
              <div className="hidden lg:block border border-gray-200 rounded-2xl p-6 bg-white sticky top-24 h-fit shadow-sm">
                
                <div className="mb-5">
                  <p className="text-[11px] font-black text-gray-900 mb-1 tracking-wide">Price Starting From</p>
                  <PricePill amount={event.price} suffix="/Person" />
                </div>

                <div className="h-px bg-gray-100 w-full mb-5"></div>

                <h3 className="text-[13px] font-black text-gray-900 leading-snug mb-5 pr-4">
                  {event.title}
                </h3>

                {/* Capacity badge */}
                <div className="mb-4">
                  {isPastDate ? (
                    <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100 px-3 py-1.5">
                      <Clock className="w-3.5 h-3.5 text-gray-500" />
                      <span className="text-xs font-black text-gray-700 tracking-wide uppercase">Date Passed</span>
                    </div>
                  ) : isSoldOut ? (
                    <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-xs font-black text-red-800 tracking-wide">Booking Full</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-xs font-black text-gray-800 tracking-wide">
                        {remainingSpots} slot{Number(remainingSpots) === 1 ? '' : 's'} left
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-4 mb-6">
                  {/* Date Time */}
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100">
                      <FaCalendarAlt className="text-[#13294B]/70 w-3.5 h-3.5" />
                    </div>
                    <div className="pt-0.5">
                      <p className="text-xs font-extrabold text-[#111827] leading-tight mb-0.5">
                        {formattedDate}{formattedTime && `, ${formattedTime}`}
                      </p>
                      <p className="text-[10px] font-semibold text-[#111827]/60">
                        {eventDate ? eventDate.toLocaleDateString("en-US", { weekday: "long" }) : "Day"}
                      </p>
                    </div>
                  </div>

                  {/* Venue */}
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center shrink-0 border border-gray-100">
                      <MapPin className="text-[#13294B]/70 w-3.5 h-3.5" />
                    </div>
                    <div className="pt-0.5">
                      <p className="text-xs font-extrabold text-[#111827] leading-tight break-words mb-0.5">
                        {event.venue || event.locationName || event.location?.name || "Venue"}
                      </p>
                      <p className="text-[10px] font-semibold text-[#111827]/60">
                        {event.location?.name || event.country?.name || "Location"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-gray-100 w-full mb-5"></div>

                {/* Booking Section */}
                <div className="w-full">
                  {eventOccurrences.length > 1 && (
                    <div className="mb-4">
                      <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-widest text-[#111827]/60">
                        Choose Date
                      </label>
                      <select
                        value={selectedOccurrenceDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full h-11 rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-bold text-[#111827] outline-none transition-all focus:border-[#13294B]"
                      >
                        {eventOccurrences.map((date, index) => {
                          const occurrence = new Date(date);
                          const isPastOccurrence = occurrence < new Date();
                          return (
                            <option key={`${date}-${index}`} value={date} disabled={isPastOccurrence}>
                              {occurrence.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                              {", "}
                              {occurrence.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                              {isPastOccurrence ? " (passed)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                  <div className="mb-4">
                    <div className="relative">
                      <FaUserFriends className="absolute left-4 top-1/2 -translate-y-1/2 text-[#13294B]/50 w-4 h-4" />
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, Number(remainingSpots || 1))}
                        value={participants}
                        onChange={e => {
                          const val = e.target.value;
                          setParticipants(val);
                          const maxParts = Math.max(1, Number(remainingSpots || 1));
                          if (Number(val) > maxParts) setParticipantsError(`Max ${maxParts} tickets`);
                          else if (Number(val) < 1 && val !== "") setParticipantsError("Min 1 ticket");
                          else setParticipantsError("");
                        }}
                        disabled={isSoldOut}
                        className={`w-full h-11 pl-11 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-[#111827] outline-none transition-all focus:border-[#13294B] ${participantsError ? "border-red-400 bg-red-50" : ""}`}
                      />
                    </div>
                    {participantsError && <p className="text-[10px] font-bold text-red-500 mt-1 ml-1">{participantsError}</p>}
                  </div>

                  <div className="booking-btn-override">
                    <style>{`
                      .booking-btn-override button {
                        background-color: #111827 !important;
                        border-radius: 9999px !important;
                        color: white !important;
                        font-weight: 700 !important;
                        padding-top: 0.8rem !important;
                        padding-bottom: 0.8rem !important;
                        font-size: 0.85rem !important;
                        box-shadow: none !important;
                        width: 100% !important;
                        border: none !important;
                      }
                      .booking-btn-override button:hover {
                        background-color: #1f2937 !important;
                      }
                    `}</style>
                    <BookingBtn
                      isDisabled={isSelectedDatePast || isSoldOut || !!participantsError || !participants || !user}
                      amount={totalPrice}
                      advancePercent={advancePercent}
                      paymentMethod={paymentMethod}
                      bookingData={{
                        eventId: event?.id,
                        experienceName: event?.title,
                        packageName: "Event Ticket",
                        participants,
                        date: selectedOccurrenceDate,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MOBILE STICKY BOTTOM BAR */}
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] px-5 py-4 flex items-center justify-between lg:hidden z-[60]">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">Starting From</p>
              <p className="text-xl font-black text-[#111827]">
                {Number(event.price || 0) === 0 ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black tracking-wide">
                      Free Event
                    </span>
                    <span className="text-xs font-semibold text-gray-500">/person</span>
                  </span>
                ) : (
                  <>
                    {formatINR(event.price)}
                    <span className="text-xs font-medium text-gray-500 ml-1 uppercase">/person</span>
                  </>
                )}
              </p>
            </div>
            <button
              onClick={() => setShowBooking(true)}
              disabled={isPastDate || isSoldOut}
              className="bg-[#13294B] hover:bg-[#0f213d] text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-[#13294B]/30 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#13294B] disabled:active:scale-100"
            >
              {isPastDate ? 'Date Passed' : isSoldOut ? 'Booking Full' : 'Book Now'}
            </button>
          </div>
        </motion.main>
      )}

      {/* Mobile Booking Drawer */}
      <AnimatePresence>
        {showBooking && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBooking(false)}
              className="fixed inset-0 bg-black/40 z-[70] lg:hidden"
            />
            {/* Drawer */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-[2.5rem] z-[80] lg:hidden px-6 pt-8 pb-10 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-black text-gray-900">Book Event</h3>
                <button 
                  onClick={() => setShowBooking(false)}
                  className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-900"
                >
                  <FaTimes />
                </button>
              </div>

              {/* Date & Guests (Mobile) - Moved to top for better visibility */}
              {eventOccurrences.length > 1 && (
                <div className="mb-5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Choose Date</label>
                  <select
                    value={selectedOccurrenceDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full h-14 rounded-2xl border-2 border-transparent bg-gray-50 px-4 text-sm font-bold text-gray-900 outline-none transition-all focus:border-[#327D81] focus:bg-white"
                  >
                    {eventOccurrences.map((date, index) => {
                      const occurrence = new Date(date);
                      const isPastOccurrence = occurrence < new Date();
                      return (
                        <option key={`${date}-${index}`} value={date} disabled={isPastOccurrence}>
                          {occurrence.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                          {", "}
                          {occurrence.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          {isPastOccurrence ? " (passed)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Date & Time</label>
                  <div className="w-full h-14 pl-4 pr-4 bg-gray-50 border-transparent border-2 rounded-2xl flex flex-col justify-center">
                      <span className="text-sm font-bold text-gray-900">{formattedDate}</span>
                      <span className="text-xs font-medium text-gray-600">{formattedTime}</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Tickets</label>
                  <div className="relative">
                    <FaUserFriends className="absolute left-4 top-1/2 -translate-y-1/2 text-[#327D81] w-4 h-4" />
                    <input
                      type="number"
                      min={1}
                      max={event?.availableSpots || event?.maxParticipants || 50}
                      value={participants}
                      onChange={e => {
                        const val = e.target.value;
                        setParticipants(val);
                        const maxParts = event?.availableSpots || event?.maxParticipants || 50;
                        if (Number(val) > maxParts) {
                          setParticipantsError(`Max ${maxParts} tickets`);
                        } else if (Number(val) < 1 && val !== "") {
                          setParticipantsError("Min 1 ticket");
                        } else {
                          setParticipantsError("");
                        }
                      }}
                      className="w-full h-14 pl-11 pr-4 bg-gray-50 border-transparent border-2 focus:border-[#327D81] focus:bg-white rounded-2xl text-sm font-bold text-gray-900 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
              {participantsError && <p className="text-xs font-bold text-red-500 mb-4 -mt-2 ml-1">{participantsError}</p>}
{/* Summary (Mobile) */}
              {participants > 0 && !participantsError && (
                <div className="bg-gray-50 rounded-2xl p-5 mb-8">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-gray-500 font-medium">Items</span>
                    <span className="font-bold text-gray-900">{formatINR(event.price || event.price)} × {participants}</span>
                  </div>
                  <div className="h-px bg-gray-200 mb-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-black text-gray-900">Total</span>
                    <span className="text-2xl font-black text-[#13294B]">{formatINR(totalPrice)}</span>
                  </div>
                </div>
              )}

              <BookingBtn
                isDisabled={isSelectedDatePast || !!participantsError || !participants || !user}
                amount={totalPrice}
                advancePercent={advancePercent}
                paymentMethod={paymentMethod}
                bookingData={{
                  eventId: event?.id,
                  experienceName: event?.title,
                  packageName: "Event Ticket",
                  participants,
                  date: selectedOccurrenceDate,
                }}
              />
              <p className="text-center text-xs font-bold text-emerald-600 mt-4 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Free cancellation up to 24h before
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Image Lightbox Modal */}
      <AnimatePresence>
        {showImageModal && selectedImageIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setShowImageModal(false)}
          >
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
              aria-label="Close"
            >
              <FaTimes className="w-5 h-5" />
            </button>

            {galleryImages.length > 1 && selectedImageIndex > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex(selectedImageIndex - 1);
                }}
                className="absolute left-4 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
                aria-label="Previous image"
              >
                <FaChevronDown className="w-6 h-6 rotate-90" />
              </button>
            )}

            {galleryImages.length > 1 && selectedImageIndex < galleryImages.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex(selectedImageIndex + 1);
                }}
                className="absolute right-4 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
                aria-label="Next image"
              >
                <FaChevronDown className="w-6 h-6 -rotate-90" />
              </button>
            )}

            <div className="relative max-w-7xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
              <img
                src={galleryImages[selectedImageIndex] || "/images/placeholders/Rectangle_1.png"}
                alt={`Gallery ${selectedImageIndex + 1}`}
                className="w-full h-full object-contain rounded-lg"
                onError={(e) => { e.currentTarget.src = "/images/placeholders/Rectangle_1.png"; }}
              />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-full text-sm font-medium">
                {selectedImageIndex + 1} / {galleryImages.length}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
