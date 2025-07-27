'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart } from 'lucide-react';

// Simple hover effects CSS
const animations = `
  .card-hover {
    transition: all 0.3s ease;
  }
  
  .card-hover:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
  }
  
  .button-hover {
    transition: all 0.2s ease;
  }
  
  .button-hover:hover {
    transform: scale(1.05);
  }
`;

// Utility function to chunk array into two rows
function chunkArray(array, chunkSize) {
  const result = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    result.push(array.slice(i, i + chunkSize));
  }
  return result;
}

export default function ExperienceCards() {
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scrollPosition, setScrollPosition] = useState(0);
  const scrollContainerRefs = [React.useRef(null), React.useRef(null)];
  const [favorites, setFavorites] = useState({});
  const [activeCountry, setActiveCountry] = useState('All Countries');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Fetch user's saved experiences on mount
  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const res = await fetch('/api/account/saved');
        if (res.ok) {
          const saved = await res.json();
          const favMap = {};
          saved.forEach(exp => { favMap[exp.id] = true; });
          setFavorites(favMap);
        }
      } catch (err) {
        // Optionally handle error
      }
    };
    fetchFavorites();
  }, []);

  // Fetch experiences from API
  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        setLoading(true);
        const countryParam = activeCountry === 'All Countries' ? '' : activeCountry;
        const response = await fetch(`/api/experiences?page=1&limit=12&country=${countryParam}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch experiences');
        }
        
        const data = await response.json();
        console.log('API Response:', data);
        setExperiences(data.experiences || data);
        setHasMore(data.hasMore !== undefined ? data.hasMore : (data.experiences || data).length === 12);
        setPage(1);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchExperiences();
  }, [activeCountry]);

  // Load more experiences
  const loadMoreExperiences = async () => {
    if (loadingMore || !hasMore) return;
    
    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const countryParam = activeCountry === 'All Countries' ? '' : activeCountry;
      const response = await fetch(`/api/experiences?page=${nextPage}&limit=12&country=${countryParam}`);
      
      if (response.ok) {
        const data = await response.json();
        const newExperiences = data.experiences || data;
        
        if (newExperiences.length > 0) {
          setExperiences(prev => [...prev, ...newExperiences]);
          setPage(nextPage);
          setHasMore(data.hasMore !== undefined ? data.hasMore : newExperiences.length === 12);
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      console.error('Error loading more experiences:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  // Update scroll functions to scroll both rows
  const scrollLeft = () => {
    scrollContainerRefs.forEach(ref => {
      if (ref.current) {
        ref.current.scrollBy({ left: -240, behavior: 'smooth' });
      }
    });
  };

  const scrollRight = async () => {
    scrollContainerRefs.forEach(ref => {
      if (ref.current) {
        ref.current.scrollBy({ left: 240, behavior: 'smooth' });
      }
    });
    // Check if we need to load more experiences (use the first row for this logic)
    const ref = scrollContainerRefs[0];
    if (ref.current) {
      const { scrollLeft, scrollWidth, clientWidth } = ref.current;
      const isNearEnd = scrollLeft + clientWidth >= scrollWidth - 100;
      if (isNearEnd && hasMore && !loadingMore) {
        await loadMoreExperiences();
      }
    }
  };

  const toggleFavorite = async (id) => {
    // Check if user is authenticated
    const auth = localStorage.getItem('auth');
    if (!auth) {
      // User is not logged in, redirect to login page with callback URL
      window.location.href = '/auth/login?callbackUrl=' + encodeURIComponent(window.location.pathname);
      return;
    }

    // Optimistically update UI
    setFavorites((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));

    if (!favorites[id]) {
      // Add to saved experiences
      await fetch('/api/account/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experienceId: id }),
      });
    } else {
      // Remove from saved experiences
      await fetch('/api/account/saved', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experienceId: id }),
      });
    }

    // Fetch updated saved experiences and update favorites state
    try {
      const res = await fetch('/api/account/saved');
      if (res.ok) {
        const saved = await res.json();
        const favMap = {};
        saved.forEach(exp => { favMap[exp.id] = true; });
        setFavorites(favMap);
      }
    } catch (err) {
      // Optionally handle error
    }
  };

  // Get unique countries from experiences
  const countries = React.useMemo(() => {
    const countrySet = new Set();
    countrySet.add('All Countries');
    
    experiences.forEach(exp => {
      if (exp.country?.name) {
        countrySet.add(exp.country.name);
      }
    });
    
    return Array.from(countrySet);
  }, [experiences]);

  // Sort experiences: featured first, then by price
  const sortedExperiences = React.useMemo(() => {
    return [...experiences].sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return a.price - b.price;
    });
  }, [experiences]);

  // Chunk experiences into two rows
  const rowCount = 2;
  const itemsPerRow = Math.ceil(sortedExperiences.length / rowCount);
  const experienceRows = chunkArray(sortedExperiences, itemsPerRow);

  // Determine heading text
  const headingText = activeCountry === 'All Countries'
    ? `All Experiences (${experiences.length})`
    : `Experiences in ${activeCountry} (${experiences.length})`;

  // Loading skeleton
  if (loading) {
    return (
      <div className="relative w-full bg-white px-3 sm:px-4 md:px-6 py-1 overflow-hidden">
        <style dangerouslySetInnerHTML={{ __html: animations }} />
        
        {/* Loading skeleton for country tabs */}
        <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-6 bg-gray-200 rounded-full w-20 animate-pulse"></div>
          ))}
        </div>

        <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
          Loading experiences...
        </h3>

        <div className="relative">
          <div className="flex gap-3 sm:gap-4 pb-2 mx-6 sm:mx-8 overflow-x-auto scrollbar-hide">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px]">
                <div className="h-32 bg-gray-200 animate-pulse"></div>
                <div className="p-3 space-y-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="relative w-full bg-white px-3 sm:px-4 md:px-6 py-1 overflow-hidden">
        <div className="text-center py-12">
          <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">Failed to Load Experiences</h3>
          <p className="text-gray-600 mb-6">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-teal-500 text-white px-6 py-2 rounded-lg hover:bg-teal-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full bg-white px-3 sm:px-4 md:px-6 py-1 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: animations }} />
      
      <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
        {countries.map((country, index) => (
          <button
            key={country}
            onClick={() => {
              setActiveCountry(country);
            }}
            className={`px-2.5 py-1 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 transform hover:scale-105 whitespace-nowrap ${
              activeCountry === country
                ? 'bg-teal-500 text-white shadow-lg'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {country}
          </button>
        ))}
      </div>

      {/* Heading for selected country */}
      <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
        {headingText}
      </h3>

      {/* Single Line with Navigation */}
      <div className="relative">
        {/* Left Navigation Button */}
        <button
          onClick={scrollLeft}
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10 button-hover"
          aria-label="Previous"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex flex-col gap-3">
          {experienceRows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              ref={scrollContainerRefs[rowIndex]}
              className="flex gap-3 sm:gap-4 pb-2 mx-6 sm:mx-8 overflow-x-auto scrollbar-hide"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              onScroll={(e) => {
                if (rowIndex === 0) { // Only trigger load more on the first row
                  const { scrollLeft, scrollWidth, clientWidth } = e.target;
                  const isNearEnd = scrollLeft + clientWidth >= scrollWidth - 100;
                  if (isNearEnd && hasMore && !loadingMore) {
                    loadMoreExperiences();
                  }
                }
              }}
            >
              {row.length === 0 && rowIndex === 0 ? (
                <div className="flex-1 text-center py-8 text-gray-500">
                  No experiences found for this country.
                </div>
              ) : (
                <>
                  {row.map((exp) => (
                    <Link key={exp.id} href={`/experiences/${exp.id}`} passHref legacyBehavior>
                      <a className="flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden card-hover relative block w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px] hover:border-teal-200 border border-transparent">
                        <div className="relative h-32">
                          <Image
                            src={exp.image || "/images/experiences/placeholder.jpg"}
                            alt={exp.title}
                            fill
                            className="object-cover"
                            onError={(e) => {
                              e.target.src = "/images/experiences/placeholder.jpg";
                            }}
                          />
                          {exp.isFeatured && (
                            <span className="absolute top-2 left-2 bg-teal-500 text-white text-xs font-semibold px-2 py-0.5 rounded">
                              Popular
                            </span>
                          )}
                          <button
                            onClick={e => { e.preventDefault(); toggleFavorite(exp.id); }}
                            className="absolute top-2 right-2 bg-white/80 rounded-full p-1 hover:bg-white shadow button-hover"
                            aria-label="Favorite"
                          >
                            <Heart
                              size={18}
                              fill={favorites[exp.id] ? '#e53e3e' : 'none'}
                              color="#e53e3e"
                              strokeWidth={2}
                            />
                          </button>
                        </div>
                        <div className="p-2 sm:p-3 flex flex-col gap-1">
                          <h3 className="text-sm sm:text-base font-semibold text-gray-900 mb-0.5 line-clamp-1">{exp.title}</h3>
                          <p className="text-gray-600 text-xs mb-1 line-clamp-2">{exp.description}</p>
                          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-gray-500 mb-1">
                            <span className="bg-teal-50 text-teal-700 px-1 sm:px-1.5 py-0.5 rounded-full">
                              {exp.locationName || '-'}
                            </span>
                            <span className="bg-teal-50 text-teal-700 px-1 sm:px-1.5 py-0.5 rounded-full">
                              {exp.duration}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-auto">
                            <span className="text-teal-600 font-semibold text-xs sm:text-sm">${exp.price}</span>
                            {exp.avgRating > 0 && (
                              <div className="flex items-center gap-1">
                                <span className="text-yellow-400 text-xs">★</span>
                                <span className="text-xs text-gray-500">{exp.avgRating.toFixed(1)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </a>
                    </Link>
                  ))}
                  {/* Loading more indicator */}
                  {loadingMore && rowIndex === 0 && (
                    <div className="flex-shrink-0">
                      <div className="bg-white rounded-lg shadow-md w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px] h-64 animate-pulse">
                        <div className="h-32 bg-gray-200 rounded-t-lg"></div>
                        <div className="p-3 space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                          <div className="h-3 bg-gray-200 rounded w-full"></div>
                          <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        {/* Right Navigation Button */}
        <button
          onClick={scrollRight}
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10 button-hover"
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
