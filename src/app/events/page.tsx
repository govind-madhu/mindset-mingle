'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '@/components/Navigation';

interface Event {
  id: string;
  title: string;
  description: string;
  price: number;
  locationName: string;
  imageUrl: string;
  dateTime: string;
  type: string;
  maxParticipants: number;
  currentParticipants?: number;
  status: string;
  host?: {
    firstName: string;
    lastName: string;
  };
  location?: {
    name: string;
  };
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [activeType, setActiveType] = useState('All Types');
  
  // Memoized type change handler to prevent unnecessary re-renders
  const handleTypeChange = React.useCallback((type: string) => {
    if (type !== activeType) {
      setActiveType(type);
    }
  }, [activeType]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  
  // Scroll functionality
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);

  // Fetch events from API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        // Only set initialLoading on the very first load
        if (initialLoading) {
          setInitialLoading(true);
        } else {
          setFilterLoading(true);
        }
        
        const typeParam = activeType === 'All Types' ? '' : activeType;
        const response = await fetch(`/api/events?page=1&limit=12&type=${typeParam}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch events');
        }
        
        const data = await response.json();
        console.log('Events API Response:', data);
        setEvents(data.events || data);
        setHasMore(data.hasMore !== undefined ? data.hasMore : (data.events || data).length === 12);
        setPage(1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setInitialLoading(false);
        setFilterLoading(false);
      }
    };

    fetchEvents();
  }, [activeType]); // Removed initialLoading from dependencies to prevent circular updates

  // Load more events
  const loadMoreEvents = async () => {
    if (loadingMore || !hasMore) return;
    
    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const typeParam = activeType === 'All Types' ? '' : activeType;
      const response = await fetch(`/api/events?page=${nextPage}&limit=12&type=${typeParam}`);
      
      if (response.ok) {
        const data = await response.json();
        const newEvents = data.events || data;
        
        if (newEvents.length > 0) {
          setEvents(prev => [...prev, ...newEvents]);
          setPage(nextPage);
          setHasMore(data.hasMore !== undefined ? data.hasMore : newEvents.length === 12);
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

  // Get unique event types from events - memoized to prevent unnecessary re-renders
  const eventTypes = React.useMemo(() => {
    const typeSet = new Set<string>();
    typeSet.add('All Types');
    
    events.forEach(event => {
      if (event.type) {
        typeSet.add(event.type);
      }
    });
    
    return Array.from(typeSet);
  }, [events]);

  // Sort events: upcoming first, then by date
  const sortedEvents = React.useMemo(() => {
    return [...events].sort((a, b) => {
      const dateA = new Date(a.dateTime);
      const dateB = new Date(b.dateTime);
      return dateA.getTime() - dateB.getTime();
    });
  }, [events]);

  // Determine heading text - memoized to prevent unnecessary re-renders
  const headingText = React.useMemo(() => {
    return activeType === 'All Types'
      ? `All Events (${events.length})`
      : `${activeType} Events (${events.length})`;
  }, [activeType, events.length]);

  // Format date for display
  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isPastEvent = (dateString: string) => {
    return new Date(dateString).getTime() < Date.now();
  };

  // Scroll functions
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

  if (initialLoading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-white pt-20 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <section className="relative bg-gradient-to-br from-[#13294b] to-[#327d81] text-white rounded-xl mb-8">
            <div className="absolute inset-0 bg-black/20 rounded-xl"></div>
            <div className="relative p-8">
              <div className="text-center">
                <h1 className="text-4xl md:text-6xl font-bold mb-6">
                  Discover Amazing Events
                </h1>
                <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-100">
                  Join local events and connect with communities around the world
                </p>
                <div className="flex justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-full px-8 py-3 border border-white/20">
                    <span className="text-lg">Join Now</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

            {/* Event Type Filter Skeleton */}
            <div className="mb-8">
              <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
                ))}
              </div>
            </div>

            {/* Heading Skeleton */}
            <div className="h-8 bg-gray-200 rounded w-64 mb-6 animate-pulse"></div>

            {/* Events Grid Skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 h-full flex flex-col animate-pulse">
                  {/* Image Skeleton */}
                  <div className="relative h-48 overflow-hidden flex-shrink-0 bg-gray-200"></div>
                  
                  {/* Content Skeleton */}
                  <div className="p-4 flex flex-col flex-grow">
                    <div className="h-6 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded mb-1"></div>
                    <div className="h-4 bg-gray-200 rounded mb-1"></div>
                    <div className="h-4 bg-gray-200 rounded mb-3 w-3/4"></div>
                    
                    {/* Date and Location Skeleton */}
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-4 bg-gray-200 rounded w-24"></div>
                      <div className="h-4 bg-gray-200 rounded w-16"></div>
                    </div>

                    {/* Bottom Section Skeleton */}
                    <div className="mt-auto pt-3 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="h-6 bg-gray-200 rounded w-16"></div>
                        <div className="h-4 bg-gray-200 rounded w-20"></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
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
        <div className="flex items-center justify-center min-h-screen pt-20">
          <div className="text-red-500">{error}</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-white pt-20 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <section className="relative bg-gradient-to-br from-[#13294b] to-[#327d81] text-white rounded-xl mb-8">
            <div className="absolute inset-0 bg-black/20 rounded-xl"></div>
            <div className="relative p-8">
              <div className="text-center">
                <h1 className="text-4xl md:text-6xl font-bold mb-6">
                  Discover Amazing Events
                </h1>
                <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-100">
                  Join local events and connect with communities around the world
                </p>
                <div className="flex justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-full px-8 py-3 border border-white/20">
                    <span className="text-lg">Join Now</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Event Type Filter */}
          <div className="mb-8">
            <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
              {eventTypes.map((type, index) => (
                <button
                  key={type}
                  onClick={() => handleTypeChange(type)}
                  className={`px-2.5 py-1 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 transform hover:scale-105 whitespace-nowrap ${
                    activeType === type
                      ? 'bg-[#327d81] text-white shadow-lg'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Heading for selected type */}
          <h3 className="text-lg sm:text-xl font-bold text-[#13294b] mb-3 sm:mb-4">
            {headingText}
          </h3>

          {/* Events Grid with Horizontal Scroll */}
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
              className="flex gap-6 pb-2 mx-6 sm:mx-8 overflow-x-auto scrollbar-hide"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              onScroll={(e) => {
                const target = e.target as HTMLDivElement;
                const { scrollLeft, scrollWidth, clientWidth } = target;
                const isNearEnd = scrollLeft + clientWidth >= scrollWidth - 100;
                
                if (isNearEnd && hasMore && !loadingMore) {
                  loadMoreEvents();
                }
              }}
            >
              {filterLoading ? (
                // Localized loading skeleton for filtering
                <div className="opacity-75 transition-opacity duration-300 flex gap-6">
                  {Array.from({ length: 8 }).map((_, index) => (
                    <div key={index} className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 h-full flex flex-col animate-pulse flex-shrink-0" style={{ width: '280px' }}>
                      {/* Image Skeleton */}
                      <div className="relative h-48 overflow-hidden flex-shrink-0 bg-gray-200"></div>
                      
                      {/* Content Skeleton */}
                      <div className="p-4 flex flex-col flex-grow">
                        <div className="h-6 bg-gray-200 rounded mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded mb-1"></div>
                        <div className="h-4 bg-gray-200 rounded mb-1"></div>
                        <div className="h-4 bg-gray-200 rounded mb-3 w-3/4"></div>
                        
                        {/* Date and Location Skeleton */}
                        <div className="flex items-center gap-2 mb-4">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                          <div className="h-4 bg-gray-200 rounded w-16"></div>
                        </div>

                        {/* Bottom Section Skeleton */}
                        <div className="mt-auto pt-3 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <div className="h-6 bg-gray-200 rounded w-16"></div>
                            <div className="h-4 bg-gray-200 rounded w-20"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                sortedEvents && sortedEvents.length > 0 && sortedEvents.map((event) => {
                  const isPast = isPastEvent(event.dateTime);

                  return (
                  <Link
                    key={event.id}
                    href={`/event/${event.id}`}
                    className="group block h-full flex-shrink-0"
                    style={{ width: '280px' }}
                  >
                    <div className="bg-white rounded-xl shadow-md overflow-hidden transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1 border border-gray-100 h-full flex flex-col">
                      {/* Image */}
                      <div className="relative h-48 overflow-hidden flex-shrink-0">
                        <Image
                          src={event.imageUrl || "https://via.placeholder.com/400x300"}
                          alt={event.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "https://via.placeholder.com/400x300";
                          }}
                        />
                        {/* Price Badge */}
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1">
                          <span className="text-[#327d81] font-semibold text-sm">
                            ${event.price === 0 ? 'Free' : event.price}
                          </span>
                        </div>
                        {/* Event Type Badge */}
                        <div className="absolute top-3 left-3 bg-[#327d81]/90 backdrop-blur-sm rounded-full px-2 py-1">
                          <span className="text-white text-xs font-medium">
                            {event.type}
                          </span>
                        </div>
                        {/* Status Badge */}
                        <div className="absolute bottom-3 left-3 bg-teal-50 text-teal-600 text-xs font-semibold px-2 py-0.5 rounded-full">
                          {event.status === 'ACTIVE' ? 'Active' : event.status}
                        </div>
                        {isPast && (
                          <div className="absolute bottom-3 right-3 bg-red-50 text-red-600 text-xs font-semibold px-2 py-0.5 rounded-full">
                            Past Event
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-4 flex flex-col flex-grow">
                        <h3 className="text-lg font-semibold text-[#13294b] mb-2 line-clamp-2 group-hover:text-[#327d81] transition-colors">
                          {event.title}
                        </h3>
                        <p className="text-gray-600 text-sm mb-3 line-clamp-3 flex-grow">
                          {event.description}
                        </p>
                        
                        {/* Date and Time */}
                        <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
                          <div className="flex items-center flex-1 min-w-0">
                            <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="truncate">{formatEventDate(event.dateTime)}</span>
                          </div>
                        </div>

                        {/* Location and Participants */}
                        <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
                          <div className="flex items-center flex-1 min-w-0">
                            <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="truncate">{event.location?.name || event.locationName}</span>
                          </div>
                          <span className="bg-[#327d81]/10 text-[#327d81] px-2 py-0.5 rounded-full text-xs flex-shrink-0">
                            {event.maxParticipants} spots
                          </span>
                        </div>

                        {/* Bottom Section */}
                        <div className="mt-auto pt-3 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <span className="text-[#327d81] font-bold text-lg">
                              ${event.price === 0 ? 'Free' : event.price}
                            </span>
                            <span className="text-gray-500 text-sm">per person</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                  );
                })
              )}
              
              {/* Loading more indicator */}
              {loadingMore && (
                <div className="flex-shrink-0">
                  <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 h-full flex flex-col animate-pulse" style={{ width: '280px' }}>
                    {/* Image Skeleton */}
                    <div className="relative h-48 overflow-hidden flex-shrink-0 bg-gray-200"></div>
                    
                    {/* Content Skeleton */}
                    <div className="p-4 flex flex-col flex-grow">
                      <div className="h-6 bg-gray-200 rounded mb-2"></div>
                      <div className="h-4 bg-gray-200 rounded mb-1"></div>
                      <div className="h-4 bg-gray-200 rounded mb-1"></div>
                      <div className="h-4 bg-gray-200 rounded mb-3 w-3/4"></div>
                      
                      {/* Date and Location Skeleton */}
                      <div className="flex items-center gap-2 mb-4">
                        <div className="h-4 bg-gray-200 rounded w-24"></div>
                        <div className="h-4 bg-gray-200 rounded w-16"></div>
                      </div>

                      {/* Bottom Section Skeleton */}
                      <div className="mt-auto pt-3 border-t border-gray-100">
                        <div className="flex items-center justify-between">
                          <div className="h-6 bg-gray-200 rounded w-16"></div>
                          <div className="h-4 bg-gray-200 rounded w-20"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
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

          {/* Load More Button */}
          {hasMore && (
            <div className="text-center mt-8">
              <button
                onClick={loadMoreEvents}
                disabled={loadingMore}
                className="bg-[#327d81] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#2a6b6f] transition-colors disabled:opacity-50"
              >
                {loadingMore ? 'Loading...' : 'Load More Events'}
              </button>
            </div>
          )}

          {/* Empty State */}
          {events.length === 0 && !loadingMore && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No events found</h3>
              <p className="text-gray-500">Check back later for new events!</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
} 