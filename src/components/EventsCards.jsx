import React, { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Ticket,
  Heart,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { useSession } from 'next-auth/react';
import { CURRENCY_SYMBOL } from "@/lib/constants";
import DateRangePicker from "@/components/DateRangePicker";
import { getClientAuthUser } from "@/lib/clientAuth";

export default function EventsCarousel({ searchQuery }) {
  const { data: session, status } = useSession();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDateFrom, setSelectedDateFrom] = useState("");
  const [selectedDateTo, setSelectedDateTo] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [savedEvents, setSavedEvents] = useState({});
  const carouselRef = useRef(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await fetch("/api/events/upcoming?page=1&limit=50");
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
        const authUser = getClientAuthUser({ sessionUser: session?.user || null });
        if (!authUser) {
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

  const formatEventBadgeDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const filteredEvents = Array.isArray(events) ? events.filter((event) => {
    if (selectedDateFrom || selectedDateTo) {
      const eventDate = new Date(event.dateTime);
      if (selectedDateFrom) {
        const from = new Date(selectedDateFrom);
        from.setHours(0, 0, 0, 0);
        if (eventDate < from) return false;
      }
      if (selectedDateTo) {
        const to = new Date(selectedDateTo);
        to.setHours(23, 59, 59, 999);
        if (eventDate > to) return false;
      }
    }
    if (searchQuery) {
      const location = event.location?.name || event.locationName || "";
      return location.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  }) : [];

  const sectionLocation = searchQuery || "Varkala";
  return (
    <div className="w-full bg-white px-4 md:px-12 py-8 overflow-hidden">
      <div className="mx-auto mb-8 max-w-4xl px-4 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-[#13294B] md:text-5xl">Happening Soon</h2>
        <p className="mt-3 text-sm leading-6 text-gray-500 md:text-base">
          Local experiences and small-group events that are coming up next.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#E1F3F5] px-5 py-2 text-sm font-semibold text-[#13294B]">
          <MapPin size={16} className="text-[#13294B]" />
          <span>{sectionLocation}</span>
        </div>
      </div>

      <div className="flex flex-col gap-4 mb-6 px-4 lg:flex-row lg:items-center lg:justify-between">
        <DateRangePicker
          valueFrom={selectedDateFrom}
          valueTo={selectedDateTo}
          onApply={(from, to) => {
            setSelectedDateFrom(from);
            setSelectedDateTo(to);
          }}
          inlinePanel={false}
          panelAlign="left"
          emptyLabel="Select Date"
          helperText="Find experiences by date"
        />
        <div className="flex gap-2 self-end lg:self-auto">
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
        className="flex min-h-[390px] overflow-x-auto gap-6 pb-6 scrollbar-hide snap-x snap-mandatory px-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[280px] h-96 bg-gray-100 rounded-3xl animate-pulse" />
          ))
        ) : filteredEvents.length === 0 ? (
          <div className="flex min-h-[360px] w-full items-center justify-center text-center text-gray-500 font-medium">
            No upcoming events match this date range yet.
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
                <div className="absolute left-4 top-4 rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[#13294B] shadow-sm">
                  {formatEventBadgeDate(event.dateTime)}
                </div>
                <div className="absolute right-4 top-4 flex flex-col items-end gap-2">
                  {event.availableSpots > 0 && event.availableSpots <= 5 ? (
                    <div className="rounded-full bg-[#fff3e8] px-3 py-1 text-[11px] font-semibold text-[#b45309] shadow-sm">
                      Few spots left
                    </div>
                  ) : null}
                  {isAuthenticated && (
                    <button
                      onClick={(e) => toggleSave(event.id, e)}
                      className="rounded-full bg-black/20 p-2 backdrop-blur-md"
                    >
                      <Heart
                        size={24}
                        fill={savedEvents[event.id] ? "#EF4444" : "none"}
                        color={savedEvents[event.id] ? "#EF4444" : "#FFFFFF"}
                      />
                    </button>
                  )}
                </div>
                <div className="absolute bottom-6 left-6 right-6">
                  <h3 className="text-white font-bold text-xl leading-tight">
                    {event.title}
                  </h3>
                </div>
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
