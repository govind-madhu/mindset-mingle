import React, { useState, useEffect } from "react";
import Link from "next/link";

const tabs = [
  "All", "For you", "Online", "Today", "This weekend",
  "Free", "Music", "Food & Drink", "Charity & Causes"
];

export default function EventsGrid() {
  const [activeTab, setActiveTab] = useState("All");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("dateTime");
  const [sortOrder, setSortOrder] = useState("asc");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const scrollContainerRef = React.useRef(null);

  // Fetch events from API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        setPage(1);
        const response = await fetch('/api/events/upcoming?page=1&limit=6');
        if (response.ok) {
          const data = await response.json();
          console.log('API Response:', data);
          setEvents(data.events || data);
          setHasMore(data.hasMore !== undefined ? data.hasMore : (data.events || data).length === 6);
        } else {
          console.error('Failed to fetch events');
        }
      } catch (error) {
        console.error('Error fetching events:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [activeTab, sortBy, sortOrder]);

  // Filter events based on active tab
  const filteredEvents = React.useMemo(() => {
    let filtered = events;

    switch (activeTab) {
      case "Today":
        const today = new Date();
        filtered = events.filter(event => {
          const eventDate = new Date(event.dateTime);
          return eventDate.toDateString() === today.toDateString();
        });
        break;
      case "This weekend":
        const now = new Date();
        const weekendStart = new Date(now);
        weekendStart.setDate(now.getDate() + (6 - now.getDay()));
        weekendStart.setHours(0, 0, 0, 0);
        const weekendEnd = new Date(weekendStart);
        weekendEnd.setDate(weekendStart.getDate() + 2);
        weekendEnd.setHours(23, 59, 59, 999);
        
        filtered = events.filter(event => {
          const eventDate = new Date(event.dateTime);
          return eventDate >= weekendStart && eventDate <= weekendEnd;
        });
        break;
      case "Free":
        filtered = events.filter(event => event.price === 0);
        break;
      case "Online":
        filtered = events.filter(event => event.type === "ONLINE");
        break;
      case "Music":
        filtered = events.filter(event => event.type === "MUSIC");
        break;
      case "Food & Drink":
        filtered = events.filter(event => event.type === "FOOD_DRINK");
        break;
      case "Charity & Causes":
        filtered = events.filter(event => event.type === "CHARITY");
        break;
      default:
        // "All" and "For you" show all events
        filtered = events;
    }

    return filtered;
  }, [events, activeTab]);

  // Sort events
  const sortedEvents = React.useMemo(() => {
    return [...filteredEvents].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case "dateTime":
          comparison = new Date(a.dateTime) - new Date(b.dateTime);
          break;
        case "price":
          comparison = a.price - b.price;
          break;
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "maxParticipants":
          comparison = a.maxParticipants - b.maxParticipants;
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredEvents, sortBy, sortOrder]);

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -240, behavior: 'smooth' });
    }
  };

  const scrollRight = async () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 240, behavior: 'smooth' });
      
      // Check if we need to load more events
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      const isNearEnd = scrollLeft + clientWidth >= scrollWidth - 100;
      
      if (isNearEnd && hasMore && !loadingMore) {
        await loadMoreEvents();
      }
    }
  };

  const loadMoreEvents = async () => {
    if (loadingMore || !hasMore) return;
    
    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const response = await fetch(`/api/events/upcoming?page=${nextPage}&limit=6&sortBy=${sortBy}&sortOrder=${sortOrder}&filter=${activeTab}`);
      
      if (response.ok) {
        const data = await response.json();
        const newEvents = data.events || data;
        
        if (newEvents.length > 0) {
          setEvents(prev => [...prev, ...newEvents]);
          setPage(nextPage);
          setHasMore(data.hasMore !== undefined ? data.hasMore : newEvents.length === 6);
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      console.error('Error loading more events:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="px-3 sm:px-4 md:px-5 py-4 bg-white">
      {/* Tabs */}
              <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
          {tabs.map((tab, index) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 transform hover:scale-105 whitespace-nowrap
                ${activeTab === tab
                  ? "bg-teal-500 text-white shadow-lg"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {tab}
            </button>
          ))}
        </div>

      {/* Title and Sort Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 sm:mb-4 gap-3">
        <h3 className="text-lg sm:text-xl font-bold text-gray-800">
          {loading ? "Loading events..." : `${sortedEvents.length} Events found`}
        </h3>
        
        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 text-xs sm:text-sm min-w-[120px] sm:min-w-[140px] focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          >
            <option value="dateTime">Date & Time</option>
            <option value="price">Price</option>
            <option value="title">Title</option>
            <option value="maxParticipants">Capacity</option>
          </select>
          
          <button
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="border border-gray-300 rounded px-3 py-1 text-xs sm:text-sm hover:bg-teal-50 hover:border-teal-300 min-w-[40px] sm:min-w-[50px] transition-colors"
          >
            {sortOrder === "asc" ? "↑" : "↓"}
          </button>
        </div>
      </div>

      {/* Single Line with Navigation */}
      <div className="relative">
        {/* Left Navigation Button */}
        <button
          onClick={scrollLeft}
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10"
          aria-label="Previous"
          style={{ marginLeft: '0px' }}
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div 
          ref={scrollContainerRef}
          className="flex gap-3 sm:gap-4 pb-2 mx-6 sm:mx-8 overflow-x-auto scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          onScroll={(e) => {
            const { scrollLeft, scrollWidth, clientWidth } = e.target;
            const isNearEnd = scrollLeft + clientWidth >= scrollWidth - 100;
            
            if (isNearEnd && hasMore && !loadingMore) {
              loadMoreEvents();
            }
          }}
        >
          {loading ? (
            // Loading skeleton
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex-shrink-0">
                <div className="bg-gray-200 rounded-lg w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px] h-64 sm:h-72 animate-pulse">
                  <div className="h-32 bg-gray-300 rounded-t-lg"></div>
                  <div className="p-3 space-y-2">
                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-300 rounded w-full"></div>
                    <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                  </div>
                </div>
              </div>
            ))
                    ) : sortedEvents.length === 0 ? (
            // No events found
            <div className="flex-1 text-center py-8 text-gray-500">
              No events found for this category.
            </div>
          ) : (
            <>
              {sortedEvents.map((event) => (
              <Link key={event.id} href={`/event/${event.id}`} passHref legacyBehavior>
                <a className="block flex-shrink-0">
                  <div
                    className="bg-white rounded-lg shadow hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 hover:border-teal-200 border border-transparent cursor-pointer w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px] h-64 sm:h-72 flex flex-col"
                  >
                    <img
                      src={event.imageUrl || "https://via.placeholder.com/300x200"}
                      alt={event.title}
                      className="w-full h-32 object-cover rounded-t-lg"
                    />
                    <div className="p-2 sm:p-3 flex-1 flex flex-col">
                      <span className="inline-block bg-teal-50 text-teal-600 text-xs font-semibold px-1.5 sm:px-2 py-1 rounded-full mb-1.5 sm:mb-2">
                        {event.status === 'ACTIVE' ? 'Active' : event.status}
                      </span>
                      <h3 className="font-semibold text-sm sm:text-base text-gray-900 leading-tight mb-1 line-clamp-2">
                        {event.title}
                      </h3>
                      <p className="text-xs text-gray-600 mb-0.5 truncate">
                        {new Date(event.dateTime).toLocaleDateString()} • {new Date(event.dateTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </p>
                      <p className="text-xs text-gray-600 mb-0.5 truncate">{event.location?.name || 'Location TBD'}</p>
                      <p className="text-xs text-gray-800 font-medium mb-0.5 truncate">
                        ${event.price === 0 ? 'Free' : event.price.toFixed(2)}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-gray-500 truncate mt-auto">
                        {event.host?.name || event.host?.firstName || 'Host TBD'} • {event.maxParticipants} spots
                      </p>
                    </div>
                  </div>
                </a>
              </Link>
            ))}
            
            {/* Loading more indicator */}
            {loadingMore && (
              <div className="flex-shrink-0">
                <div className="bg-gray-200 rounded-lg w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px] h-64 sm:h-72 animate-pulse">
                  <div className="h-32 bg-gray-300 rounded-t-lg"></div>
                  <div className="p-3 space-y-2">
                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-300 rounded w-full"></div>
                    <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                  </div>
                </div>
              </div>
            )}
            </>
          )}
        </div>

        {/* Right Navigation Button */}
        <button
          onClick={scrollRight}
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10"
          aria-label="Next"
          style={{ marginRight: '-16px' }}
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
