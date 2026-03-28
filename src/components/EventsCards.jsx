import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Ticket,
  Heart,
} from "lucide-react";
import Link from "next/link";
import { useSession } from 'next-auth/react';

export default function EventsCarousel({ searchQuery }) {
  const { data: session, status } = useSession();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  // Save functionality states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [savedEvents, setSavedEvents] = useState({});
  const carouselRef = useRef(null);
  const dateInputRef = useRef(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await fetch("/api/events/upcoming?page=1&limit=50");
        const data = await res.json();
        
        // Ensure we always set an array
        if (data.events && Array.isArray(data.events)) {
          setEvents(data.events);
        } else if (Array.isArray(data)) {
          setEvents(data);
        } else {
          console.error('Invalid events data structure:', data);
          setEvents([]);
        }
      } catch (err) {
        console.error('Error fetching events:', err);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  // Check authentication status and fetch user's saved events
  useEffect(() => {
    const checkAuthAndFetchSaved = async () => {
      try {
        // Check if user is authenticated (NextAuth session or legacy auth)
        const auth = localStorage.getItem("auth");
        const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
        const hasNextAuthSession = session && session.user;
        
        if (!auth && !userCookie && !hasNextAuthSession) {
          setIsAuthenticated(false);
          return;
        }
        setIsAuthenticated(true);

        const res = await fetch("/api/account/saved-events");
        if (res.ok) {
          const saved = await res.json();
          const savedMap = {};
          saved.forEach((event) => {
            savedMap[event.id] = true;
          });
          setSavedEvents(savedMap);
        }
      } catch (error) {
        console.error("Error checking saved events:", error);
      }
    };

    // Only run auth check when session status is determined
    if (status !== 'loading') {
      checkAuthAndFetchSaved();
    }
  }, [session, status]);

  // Toggle save functionality
  const toggleSave = async (eventId, e) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Stop event bubbling
    
    // Check authentication - check localStorage, cookie, and NextAuth session
    const auth = localStorage.getItem("auth");
    const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
    const hasNextAuthSession = session && session.user;
    
    if (!auth && !userCookie && !hasNextAuthSession) {
      window.location.href = "/auth/login?callbackUrl=" + encodeURIComponent(window.location.pathname);
      return;
    }

    setSavedEvents((prev) => ({
      ...prev,
      [eventId]: !prev[eventId],
    }));

    try {
      if (!savedEvents[eventId]) {
        await fetch("/api/account/saved-events", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId: eventId,
          }),
        });
      } else {
        await fetch("/api/account/saved-events", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId: eventId,
          }),
        });
      }

      // Refresh saved events
      const res = await fetch("/api/account/saved-events");
      if (res.ok) {
        const saved = await res.json();
        const savedMap = {};
        saved.forEach((event) => {
          savedMap[event.id] = true;
        });
        setSavedEvents(savedMap);
      }
    } catch (error) {
      console.error("Error toggling save:", error);
      // Revert optimistic update on error
      setSavedEvents((prev) => ({
        ...prev,
        [eventId]: !prev[eventId],
      }));
    }
  };

  const scroll = (direction) => {
    if (!carouselRef.current) return;
    const container = carouselRef.current;
    const cardWidth = container.firstChild?.offsetWidth || 220;
    const scrollAmount = cardWidth * 7 + 24;
    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  // Drag handlers (mouse + touch)
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartX(e.pageX - carouselRef.current.offsetLeft);
    setScrollLeft(carouselRef.current.scrollLeft);
    carouselRef.current.style.cursor = "grabbing";
    carouselRef.current.style.userSelect = "none";
  };
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - carouselRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    carouselRef.current.scrollLeft = scrollLeft - walk;
  };
  const handleMouseUp = () => {
    setIsDragging(false);
    if (carouselRef.current) {
      carouselRef.current.style.cursor = "grab";
      carouselRef.current.style.userSelect = "auto";
    }
  };
  const handleMouseLeave = () => {
    if (isDragging) handleMouseUp();
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    setStartX(e.touches[0].pageX - carouselRef.current.offsetLeft);
    setScrollLeft(carouselRef.current.scrollLeft);
  };
  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const x = e.touches[0].pageX - carouselRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    carouselRef.current.scrollLeft = scrollLeft - walk;
  };
  const handleTouchEnd = () => setIsDragging(false);

  const openDatePicker = () => {
    if (dateInputRef.current) {
      if (typeof dateInputRef.current.showPicker === "function") {
        dateInputRef.current.showPicker();
      } else {
        dateInputRef.current.click();
      }
    }
  };

  const formatDateLabel = (ymd) => {
    if (!ymd) return "Select End Date";
    const [year, month, day] = ymd.split("-");
    return `Until ${day}/${month}/${year}`;
  };

  const formatEventDateTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const filteredEvents = Array.isArray(events) ? events.filter((event) => {
    // filter by date range (from today to selected date)
    if (selectedDate) {
      const eventDate = new Date(event.dateTime);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Start of today
      
      const selectedDateObj = new Date(selectedDate);
      selectedDateObj.setHours(23, 59, 59, 999); // End of selected date
      
      // Show events from today up to the selected date
      if (eventDate < today || eventDate > selectedDateObj) {
        return false;
      }
    }

    // filter by search query (country/location)
    if (searchQuery) {
      const location = event.location?.name || event.locationName || "";
      return location.toLowerCase().includes(searchQuery.toLowerCase());
    }

    return true;
  }) : [];

  return (
    <div className="px-6 py-8 mb-2 bg-white">
      {/* Title row */}
      <div className="flex flex-col mb-5 items-center">
        <h2 className="text-lg sm:text-3xl font-bold text-[#13294B] mb-3 text-center">
          Happening Soon
        </h2>
    
        <div className="bg-[#E6F4F1] mb-2 px-4 py-2 rounded-full flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="#13294B"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 11c1.657 0 3-1.343 3-3S13.657 5 12 5 9 6.343 9 8s1.343 3 3 3z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 22s8-7.16 8-14a8 8 0 10-16 0c0 6.84 8 14 8 14z"
            />
          </svg>
          <span className="text-[#13294B] font-medium">
            {searchQuery ? searchQuery : "All Locations"}
          </span>
        </div>
      </div>

      {/* Controls row */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-2">
          <div className="relative inline-block">
            <button
              onClick={openDatePicker}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-sm text-[#13294B] font-medium hover:bg-gray-200"
            >
              <Calendar size={16} /> {formatDateLabel(selectedDate)}
            </button>
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="absolute left-2 top-2 w-4 h-4 opacity-0 pointer-events-none text-[#13294B]"
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>
          {selectedDate && (
            <button
              onClick={() => setSelectedDate("")}
              className="text-sm text-blue-600 hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="bg-gray-100 rounded-full p-2 hover:bg-gray-200"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="bg-gray-100 rounded-full p-2 hover:bg-gray-200"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Cards Carousel */}
      <div
        ref={carouselRef}
        className="flex gap-4 overflow-x-auto scroll-smooth cursor-grab active:cursor-grabbing no-scrollbar"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {loading ? (
          Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="w-[220px] h-72 bg-gray-200 rounded-t-2xl animate-pulse"
            />
          ))
        ) : filteredEvents.length === 0 ? (
          <div className="w-full flex justify-center items-center py-10">
            <p className="text-gray-500 text-lg font-medium">
              No events available
            </p>
          </div>
        ) : (
          filteredEvents.map((event) => (
            <Link key={event.id} href={`/event/${event.id}`} passHref>
              <div className="min-w-[220px] max-w-[220px] bg-white rounded-t-2xl hover:shadow-lg transition duration-300 flex-shrink-0">
                <div className="relative rounded-2xl overflow-hidden">
                  <img
                    src={event.imageUrl || event.thumbnailUrl || "https://via.placeholder.com/300x200"}
                    alt={event.title}
                    className="w-full h-[12rem] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                  {/* Save button - only show for authenticated users */}
                  {isAuthenticated && (
                    <button
                      onClick={(e) => toggleSave(event.id, e)}
                      className="absolute top-3 right-3 rounded-full p-1.5 bg-transparent text-white hover:bg-black/20 transition-colors"
                    >
                      <Heart
                        size={20}
                        className="drop-shadow"
                        fill={savedEvents[event.id] ? '#e53e3e' : 'none'}
                        strokeWidth={2}
                        color={savedEvents[event.id] ? '#e53e3e' : '#ffffff'}
                      />
                    </button>
                  )}
                  <div className="absolute bottom-3 left-3 text-white font-semibold text-sm">
                    {event.title}
                  </div>
                </div>

                <div className="p-3 space-y-1 text-sm">
                  <p className="flex items-center gap-1 font-semibold text-black">
                    <MapPin size={14} />{" "}
                    {event.location?.name ||
                      event.locationName ||
                      "Location"}
                  </p>
                  <p className="text-black flex items-center gap-1">
                    <Ticket size={14} />{" "}
                    {(() => {
                      const maxP = Number(event.maxParticipants ?? 0);
                      const current = Number(event.currentParticipants ?? 0);
                      const remaining =
                        typeof event.availableSpots === "number"
                          ? Number(event.availableSpots)
                          : Math.max(0, maxP - current);
                      const isFull = remaining <= 0;
                      return (
                        <span className="flex items-center gap-2">
                          <span className="text-black">Slot Remaining</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                              isFull
                                ? "bg-red-50 text-red-800 border-red-200"
                                : "bg-emerald-50 text-emerald-800 border-emerald-200"
                            }`}
                          >
                            {isFull ? "Booking Full" : `${remaining}/${maxP}`}
                          </span>
                        </span>
                      );
                    })()}
                  </p>
                  <div className="flex items-center justify-between">
                    {event.dateTime && (
                      <p className="text-black flex items-center gap-1">
                        <Calendar size={14} />{" "}
                        {formatEventDateTime(event.dateTime)}
                      </p>
                    )}
                    <span className="font-bold text-black">
                      {Number(event.price ?? 0) === 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-800 border-emerald-200">
                          Free
                        </span>
                      ) : (
                        <>₹{event.price ?? 0}</>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
