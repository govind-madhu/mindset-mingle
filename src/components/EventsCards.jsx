import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Ticket,
  Heart,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from 'next-auth/react';
import { CURRENCY_SYMBOL } from "@/lib/constants";

export default function EventsCarousel({ searchQuery }) {
  const { data: session, status } = useSession();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [savedEvents, setSavedEvents] = useState({});
  const carouselRef = useRef(null);
  const fromDateInputRef = useRef(null);
  const toDateInputRef = useRef(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await fetch("/api/events/upcoming?page=1&limit=50&includePast=true");
        const data = await res.json();
        if (data.events && Array.isArray(data.events)) {
          setEvents(data.events);
        } else if (Array.isArray(data)) {
          setEvents(data);
        } else {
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

  useEffect(() => {
    const checkAuthAndFetchSaved = async () => {
      try {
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

    if (status !== 'loading') {
      checkAuthAndFetchSaved();
    }
  }, [session, status]);

  const toggleSave = async (eventId, e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!isAuthenticated) {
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
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: eventId }),
        });
      } else {
        await fetch("/api/account/saved-events", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId: eventId }),
        });
      }
    } catch (error) {
      console.error("Error toggling save:", error);
      setSavedEvents((prev) => ({
        ...prev,
        [eventId]: !prev[eventId],
      }));
    }
  };

  const scroll = (direction) => {
    if (carouselRef.current) {
      const scrollAmount = 400;
      carouselRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const openDatePicker = (type) => {
    const ref = type === "from" ? fromDateInputRef.current : toDateInputRef.current;
    if (ref) {
      if (typeof ref.showPicker === "function") {
        ref.showPicker();
      } else {
        ref.click();
      }
    }
  };

  const formatDateLabel = (ymd) => {
    if (!ymd) return "Select Date";
    const [year, month, day] = ymd.split("-");
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatEventDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatEventTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const isPastEvent = (iso) => {
    if (!iso) return false;
    return new Date(iso).getTime() < Date.now();
  };

  const filteredEvents = Array.isArray(events) ? events.filter((event) => {
    if (fromDate) {
      const eventDate = new Date(event.dateTime);
      const from = new Date(fromDate);
      from.setHours(0, 0, 0, 0);
      if (eventDate < from) return false;
    }
    if (toDate) {
      const eventDate = new Date(event.dateTime);
      const to = new Date(toDate);
      to.setHours(23, 59, 59, 999);
      if (eventDate > to) return false;
    }
    if (searchQuery) {
      const location = event.location?.name || event.locationName || "";
      return location.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  }) : [];

  return (
    <div className="w-full bg-white px-4 md:px-12 py-8 overflow-hidden">
      <div className="flex flex-col items-center mb-10">
        <h2 className="text-2xl md:text-4xl font-bold text-[#13294B] mb-4">Happening Soon</h2>
        <div className="bg-[#E1F3F5] px-6 py-2 rounded-full flex items-center gap-2">
          <MapPin size={18} className="text-[#13294B]" />
          <span className="text-[#13294B] font-semibold text-sm">
            {searchQuery || "All Locations"}
          </span>
        </div>
      </div>

      <div className="flex justify-between items-center mb-6 px-4">
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => openDatePicker("from")}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#F3F4F6] rounded-2xl text-sm text-[#13294B] font-bold shadow-sm hover:bg-gray-200 transition-colors"
            >
              <Calendar size={16} className="text-[#334155]" />
              From: {formatDateLabel(fromDate)}
              <ChevronRight size={14} className="rotate-90 text-[#334155]" />
            </button>
            <input
              ref={fromDateInputRef}
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              className="absolute opacity-0 pointer-events-none"
            />
          </div>

          <div className="relative">
            <button
              onClick={() => openDatePicker("to")}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#F3F4F6] rounded-2xl text-sm text-[#13294B] font-bold shadow-sm hover:bg-gray-200 transition-colors"
            >
              <Calendar size={16} className="text-[#334155]" />
              To: {formatDateLabel(toDate)}
              <ChevronRight size={14} className="rotate-90 text-[#334155]" />
            </button>
            <input
              ref={toDateInputRef}
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              className="absolute opacity-0 pointer-events-none"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => scroll("left")}
            className="p-3 rounded-full bg-[#F3F4F6] hover:bg-gray-200 transition-colors text-[#13294B]"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-3 rounded-full bg-[#F3F4F6] hover:bg-gray-200 transition-colors text-[#13294B]"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div
        ref={carouselRef}
        className="flex overflow-x-auto gap-6 pb-6 scrollbar-hide snap-x snap-mandatory px-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[280px] h-96 bg-gray-100 rounded-3xl animate-pulse" />
          ))
        ) : filteredEvents.length === 0 ? (
          <div className="w-full text-center py-20 text-gray-500 font-medium">
            No events available for this selection.
          </div>
        ) : (
          filteredEvents.map((event) => (
            <Link key={event.id} href={`/event/${event.id}`} className="snap-start min-w-[280px] group">
              <div className="relative h-64 w-64 rounded-[2.5rem] overflow-hidden mb-4 shadow-lg">
                <img
                  src={event.imageUrl || event.thumbnailUrl || "https://via.placeholder.com/400x400"}
                  alt={event.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                {isPastEvent(event.dateTime) && (
                  <span className="absolute top-4 left-4 rounded-full bg-red-50/95 text-red-700 text-xs font-bold px-3 py-1">
                    Past Event
                  </span>
                )}
                <div className="absolute bottom-6 left-6 right-6">
                  <h3 className="text-white font-bold text-xl leading-tight">
                    {event.title}
                  </h3>
                </div>
                {isAuthenticated && (
                  <button
                    onClick={(e) => toggleSave(event.id, e)}
                    className="absolute top-4 right-4 p-2 rounded-full bg-black/20 backdrop-blur-md"
                  >
                    <Heart
                      size={24}
                      fill={savedEvents[event.id] ? "#EF4444" : "none"}
                      color={savedEvents[event.id] ? "#EF4444" : "#FFFFFF"}
                    />
                  </button>
                )}
              </div>

              <div className="space-y-1.5 px-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin size={16} className="shrink-0" />
                  <span className="text-sm font-semibold truncate">
                    {event.location?.name || event.locationName || "Varkala, Kerala"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-gray-600">
                  <Ticket size={16} className="shrink-0" />
                  <span className="text-sm font-semibold">
                    Slot Remaining {event.availableSpots ?? 0}/{event.maxParticipants ?? 0}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar size={16} className="shrink-0" />
                    <span className="text-sm font-semibold">
                      {formatEventDate(event.dateTime)} -{formatEventTime(event.dateTime)}
                    </span>
                  </div>
                  <span className="text-lg font-black text-gray-900 font-sans">
                    {CURRENCY_SYMBOL}{event.price ?? 0}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}
