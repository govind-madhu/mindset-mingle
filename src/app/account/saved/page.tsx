'use client';

import { useState, useEffect } from 'react';
import { MapPin, Clock, Users, Heart, Calendar, ChevronRight } from 'lucide-react';
import { CURRENCY_SYMBOL } from "@/lib/constants";

export default function SavedExperiencesPage() {
  const [savedExperiences, setSavedExperiences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        const res = await fetch('/api/account/saved');
        if (!res.ok) throw new Error('Failed to fetch experiences');
        const data = await res.json();
        setSavedExperiences(data);
      } catch (err) {
        setSavedExperiences([]);
      } finally {
        setLoading(false);
      }
    };
    fetchExperiences();
  }, []);

  const removeExperience = async (experienceId: number) => {
    try {
      const res = await fetch('/api/account/saved', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ experienceId }),
      });

      if (res.ok) {
        setSavedExperiences(savedExperiences.filter((exp) => exp.id !== experienceId));
      } else {
        console.error('Failed to remove saved experience');
      }
    } catch (error) {
      console.error('Error removing saved experience:', error);
    }
  };

  return (
    <div className='p-6'>
      <style dangerouslySetInnerHTML={{ __html: `
        .card-hover { transition: all 0.3s ease; }
        .card-hover:hover { transform: translateY(-4px); shadow: 0 10px 20px rgba(0,0,0,0.1); }
      ` }} />
      
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Saved Experiences
        </h2>
        <p className="text-gray-500 mt-1">Your wishlist of curated experiences</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="relative h-64 sm:h-[18rem] rounded-2xl bg-gray-200 animate-pulse overflow-hidden shadow-md" />
          ))}
        </div>
      ) : savedExperiences.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
          <Heart className="mx-auto h-12 w-12 text-red-100 fill-red-500" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">No saved experiences</h3>
          <p className="mt-2 text-gray-500">
            Experiences you save will appear here for easy booking.
          </p>
          <a href="/" className="mt-6 inline-flex items-center text-teal-600 font-medium hover:text-teal-700">
            Explore Experiences <ChevronRight className="ml-1 h-4 w-4" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedExperiences.map((experience) => {
            const displayLocation = typeof experience.location === 'string' 
              ? experience.location 
              : experience.location?.name || '';
            
            const displayCountry = typeof experience.country === 'string'
              ? experience.country
              : experience.country?.name || '';
            
            // Prioritize already formatted 'image' property from API, then media, then fallback
            const cardImage = 
              experience.image || 
              (experience.media && experience.media[0]?.url) || 
              experience.imageUrl || 
              '/images/experiences/placeholder.jpg';
            
            return (
              <div
                key={experience.id}
                className="group relative h-64 sm:h-[18rem] overflow-hidden rounded-2xl shadow-md card-hover cursor-pointer"
                onClick={() => window.location.href = `/experiences/${experience.id}`}
              >
                {/* Background Image */}
                <img
                  src={cardImage}
                  alt={experience.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

                {/* Top Action (Remove) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeExperience(experience.id);
                  }}
                  className="absolute top-3 right-3 p-2 bg-black/20 backdrop-blur-md rounded-full text-white hover:bg-red-500 transition-colors z-10"
                >
                  <Heart className="h-5 w-5 fill-red-500 text-red-500" />
                </button>

                {/* Bottom Content */}
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <h3 className="text-white text-lg font-bold mb-1 line-clamp-1">
                    {experience.title}
                  </h3>
                  
                  <div className="flex items-center text-white/90 text-sm mb-3">
                    <MapPin className="h-3.5 w-3.5 mr-1" />
                    <span className="truncate">
                      {displayLocation}{displayLocation && displayCountry ? ', ' : ''}{displayCountry}
                    </span>
                  </div>

                  <div className="flex items-end justify-between">
                    <div className="flex flex-wrap gap-2">
                       <div className="flex items-center text-white/80 text-xs py-1 px-2 bg-white/10 rounded-md backdrop-blur-sm border border-white/10">
                        <Clock className="h-3 w-3 mr-1" />
                        {experience.duration || '2-3 hrs'}
                      </div>
                    </div>
                    <div className="text-right text-white">
                      <p className="text-[10px] opacity-80 leading-none">Price per person</p>
                      <p className="text-xl font-bold leading-none mt-1">{CURRENCY_SYMBOL}{experience.price}</p>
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