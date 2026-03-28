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
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Heart className="h-6 w-6 text-red-500" />
          Saved Events
        </h1>
        <p className="text-gray-600 mt-2">Events you've saved for later</p>
      </div>

      {loading ? (
        <div className="text-center py-8">Loading saved events...</div>
      ) : savedEvents.length === 0 ? (
        <div className="text-center py-12">
          <Heart className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No saved events</h3>
          <p className="mt-1 text-sm text-gray-500">Start browsing to save events you're interested in!</p>
          <div className="mt-6">
            <a href="/events" className="text-blue-600 hover:text-blue-500">Browse events →</a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedEvents.map((event) => (
            <div key={event.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              <div className="relative">
                <img
                  src={event.imageUrl || event.thumbnailUrl || '/images/placeholder-event.jpg'}
                  alt={event.title}
                  className="w-full h-48 object-cover"
                />
                <button
                  onClick={() => removeSavedEvent(event.id)}
                  className="absolute top-2 right-2 p-2 bg-white/80 rounded-full hover:bg-white"
                  title="Remove from saved"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </button>
              </div>
              
              <div className="p-6">
                <h3 className="font-semibold text-gray-900 mb-2">{event.title}</h3>
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{event.description}</p>
                
                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{event.location?.name || 'Location TBA'}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {new Date(event.dateTime).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>Max {event.maxParticipants} participants</span>
                  </div>
                </div>
                
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-bold text-lg">{CURRENCY_SYMBOL}{event.price}</span>
                  <a
                    href={`/event/${event.id}`}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}