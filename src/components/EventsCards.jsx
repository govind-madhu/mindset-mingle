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
import { CURRENCY_SYMBOL } from "@/lib/constants";

export default function EventsCarousel({ searchQuery }) {
  const { data: session, status } = useSession();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState("");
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

  const animations = `
    .card-hover {
      transition: all 0.3s ease;
    }
    .card-hover:hover {
      transform: translateY(-4px);
      box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
    }
  `;

  return (
    <div className="relative w-full bg-white px-3 md:px-6 py-6 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: animations }} />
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
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-sm text-[#13294B] font-medium hover:bg-gray-200 shadow-sm"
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
              className="text-sm text-blue-600 hover:underline px-2"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6 mb-8 justify-center">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="relative overflow-hidden rounded-2xl shadow-md h-[22rem] bg-gray-200 animate-pulse"
            />
          ))
        ) : filteredEvents.length === 0 ? (
          <div className="col-span-full w-full flex justify-center items-center py-10">
            <p className="text-gray-500 text-lg font-medium">
              No events available
            </p>
          </div>
        ) : (
          filteredEvents.map((event) => (
            <Link key={event.id} href={`/event/${event.id}`} passHref legacyBehavior>
              <a className="relative block overflow-hidden rounded-2xl shadow-md card-hover border border-transparent hover:border-[#0C8CE9]/30">
                <div className="relative h-64 sm:h-[18rem]">
                  <img
                    src={event.imageUrl || event.thumbnailUrl || "https://via.placeholder.com/300x200"}
                    alt={event.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                  
                  {/* Top-left slot tags */}
                  <div className="absolute top-3 left-3 flex gap-2">
                    {(() => {
                      const maxP = Number(event.maxParticipants ?? 0);
                      const current = Number(event.currentParticipants ?? 0);
                      const remaining = typeof event.availableSpots === "number"
                          ? Number(event.availableSpots)
                          : Math.max(0, maxP - current);
                      const isFull = remaining <= 0;
                      return (
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold border uppercase tracking-wider backdrop-blur-sm ${
                            isFull 
                              ? "bg-red-500/80 text-white border-red-500/50" 
                              : "bg-emerald-500/80 text-white border-emerald-500/50"
                          }`}
                        >
                          {isFull ? "Booking Full" : `${remaining} Slots Left`}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Save button - only show for authenticated users */}
                  {isAuthenticated && (
                    <button
                      onClick={(e) => toggleSave(event.id, e)}
                      className="absolute top-3 right-3 rounded-full p-1.5 bg-transparent text-white"
                    >
                      <Heart
                        size={28}
                        className="drop-shadow"
                        fill={savedEvents[event.id] ? '#e53e3e' : 'none'}
                        strokeWidth={3}
                        color={savedEvents[event.id] ? '#e53e3e' : '#ffffff'}
                      />
                    </button>
                  )}
                  
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="text-white text-base sm:text-lg font-semibold mb-1 line-clamp-1">
                      {event.title}
                    </h3>
                    
                    {event.dateTime && (
                      <p className="text-white/85 text-xs sm:text-sm line-clamp-1 mb-3 flex items-center gap-1.5">
                        <Calendar size={14} />{" "}
                        {formatEventDateTime(event.dateTime)}
                      </p>
                    )}
                    
                    <div className="mt-2 flex items-end justify-between">
                      <div className="flex items-center text-white text-xs sm:text-sm truncate max-w-[65%]">
                        <MapPin size={14} className="mr-1.5 opacity-90" />
                        <span className="truncate">
                          {event.location?.name || event.locationName || "Location"}
                        </span>
                      </div>
                      <div className="text-right text-white">
                        <div className="text-[10px] sm:text-xs opacity-90 leading-tight">Price</div>
                        <div className="text-sm sm:text-base font-semibold leading-tight">
                          {Number(event.price ?? 0) === 0 ? "Free" : `${CURRENCY_SYMBOL}${event.price ?? 0}`}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </a>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
