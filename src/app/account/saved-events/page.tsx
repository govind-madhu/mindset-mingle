'use client';

import React, { useState, useEffect } from 'react';
import { MapPin, Clock, Users, Heart, Calendar, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { CURRENCY_SYMBOL } from "@/lib/constants";

export default function SavedEventsPage() {
  const [savedEvents, setSavedEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSavedEvents = async () => {
      try {
        const res = await fetch('/api/account/saved-events');
        if (res.ok) {
          const data = await res.json();
          setSavedEvents(data);
        } else {
          setSavedEvents([]);
        }
      } catch (error) {
        console.error('Error fetching saved events:', error);
        setSavedEvents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSavedEvents();
  }, []);

  const removeSavedEvent = async (eventId: number) => {
    try {
      const res = await fetch('/api/account/saved-events', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ eventId }),
      });

      if (res.ok) {
        setSavedEvents(savedEvents.filter((event) => event.id !== eventId));
      }
    } catch (error) {
      console.error('Error removing saved event:', error);
    }
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatEventTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white p-6 rounded-lg shadow animate-pulse">
            <div className="flex gap-4">
              <div className="w-24 h-24 bg-gray-200 rounded-lg"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className='p-6'>
      <style dangerouslySetInnerHTML={{ __html: `
        .card-hover { transition: all 0.3s ease; }
        .card-hover:hover { transform: translateY(-4px); shadow: 0 10px 20px rgba(0,0,0,0.1); }
      ` }} />
      
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
           Saved Events
        </h1>
        <p className="text-gray-500 mt-1">Events you've favorited for later</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="relative h-64 sm:h-[18rem] rounded-2xl bg-gray-200 animate-pulse overflow-hidden shadow-md" />
          ))}
        </div>
      ) : savedEvents.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
          <Heart className="mx-auto h-12 w-12 text-red-100 fill-red-500" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">No saved events</h3>
          <p className="mt-2 text-gray-500">Explore our upcoming events to find your next adventure.</p>
          <div className="mt-8">
            <a href="/events" className="inline-flex items-center text-blue-600 font-medium hover:text-blue-500">Browse events →</a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedEvents.map((event) => {
            const displayLocation = typeof event.location === 'string' 
              ? event.location 
              : event.location?.name || 'Location TBA';
            
            const cardImage = 
              event.image || 
              (event.media && event.media[0]?.url) || 
              event.imageUrl || 
              event.thumbnailUrl || 
              '/images/placeholder-event.jpg';

            return (
              <div 
                key={event.id} 
                className="group relative h-64 sm:h-[18rem] overflow-hidden rounded-2xl shadow-md card-hover cursor-pointer"
                onClick={() => window.location.href = `/event/${event.id}`}
              >
                {/* Background Image */}
                <img
                  src={cardImage}
                  alt={event.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

                {/* Top Action (Remove) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeSavedEvent(event.id);
                  }}
                  className="absolute top-3 right-3 p-2 bg-black/20 backdrop-blur-md rounded-full text-white hover:bg-red-500 transition-colors z-10"
                  title="Remove from saved"
                >
                  <Heart className="h-5 w-5 fill-red-500 text-red-500" />
                </button>

                {/* Bottom Content Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <h3 className="text-white text-lg font-bold mb-1 line-clamp-1">{event.title}</h3>
                  
                  <div className="flex items-center text-white/90 text-sm mb-3">
                    <MapPin className="h-3.5 w-3.5 mr-1" />
                    <span className="truncate">{displayLocation}</span>
                  </div>
                  
                  <div className="flex items-end justify-between">
                    <div className="space-y-1.5 font-medium">
                      <div className="flex items-center text-white/80 text-xs py-1 px-2 bg-white/10 rounded-md backdrop-blur-sm border border-white/10">
                        <Calendar className="h-3 w-3 mr-1" />
                        <span>
                          {new Date(event.dateTime).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      
                      {event.isFull ? (
                         <div className="flex items-center text-white text-[10px] font-bold py-1 px-2 bg-red-500 rounded-md uppercase tracking-wider shadow-lg shadow-red-500/20 w-fit">
                          Booking Full
                        </div>
                      ) : (
                        <div className="flex items-center text-white/80 text-xs py-1 px-2 bg-white/10 rounded-md backdrop-blur-sm border border-white/10 w-fit">
                          <Users className="h-3 w-3 mr-1" />
                          <span>{event.slotsLeft} slots left</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="text-right text-white">
                      <p className="text-[10px] opacity-80 leading-none">Registration fee</p>
                      <p className="text-xl font-bold leading-none mt-1">{CURRENCY_SYMBOL}{event.price}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}