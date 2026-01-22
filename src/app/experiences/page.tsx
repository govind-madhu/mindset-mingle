'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '@/components/Navigation';
import { Heart } from 'lucide-react';

interface Experience {
  id: string;
  title: string;
  description: string;
  price: number;
  locationName: string;
  image: string;
  avgRating: number;
  duration: string;
  isFeatured?: boolean;
  country?: {
    name: string;
  };
  packages?: Array<{
    id: string;
    name: string;
    pricePerPerson: number;
    duration: string;
  }>;
}

export default function ExperiencesPage() {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [activeCountry, setActiveCountry] = useState('All Countries');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [favorites, setFavorites] = useState<{[key: string]: boolean}>({});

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
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchExperiences();
  }, [activeCountry]);

  // Fetch user's saved experiences on mount
  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        // Check if user is authenticated before fetching favorites
        const auth = localStorage.getItem('auth');
        const userCookie = document.cookie.split('; ').find(row => row.startsWith('user='));
        
        if (!auth && !userCookie) {
          // User not authenticated, don't fetch favorites
          return;
        }

        const res = await fetch('/api/account/saved');
        if (res.ok) {
          const saved = await res.json();
          const favMap: {[key: string]: boolean} = {};
          saved.forEach((exp: any) => { favMap[exp.id] = true; });
          setFavorites(favMap);
        }
      } catch (err) {
        // Optionally handle error
      }
    };
    fetchFavorites();
  }, []);

  // Toggle favorite function
  const toggleFavorite = async (id: string) => {
    // Check authentication - check both localStorage and cookie
    const auth = localStorage.getItem('auth');
    const userCookie = document.cookie.split('; ').find(row => row.startsWith('user='));
    
    if (!auth && !userCookie) {
      // User is not logged in, redirect to login page
      window.location.href = '/auth/login';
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
        const favMap: {[key: string]: boolean} = {};
        saved.forEach((exp: any) => { favMap[exp.id] = true; });
        setFavorites(favMap);
      }
    } catch (err) {
      // Optionally handle error
    }
  };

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

  // Get unique countries from experiences
  const countries = React.useMemo(() => {
    const countrySet = new Set<string>();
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

  // Determine heading text
  const headingText = activeCountry === 'All Countries'
    ? `All Experiences (${experiences.length})`
    : `Experiences in ${activeCountry} (${experiences.length})`;

  if (loading) {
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
                  Discover Unique Experiences
                </h1>
                <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-100">
                  Connect with local hosts and immerse yourself in authentic experiences around the world
                </p>
                <div className="flex justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-full px-8 py-3 border border-white/20">
                    <span className="text-lg">Explore Now</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

            {/* Country Filter Skeleton */}
            <div className="mb-8">
              <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
                ))}
              </div>
            </div>

            {/* Heading Skeleton */}
            <div className="h-8 bg-gray-200 rounded w-64 mb-6 animate-pulse"></div>

            {/* Experiences Grid Skeleton */}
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
                    
                    {/* Location and Duration Skeleton */}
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
          {/* Header - Always visible */}
          <section className="relative bg-gradient-to-br from-[#13294b] to-[#327d81] text-white rounded-xl mb-8">
            <div className="absolute inset-0 bg-black/20 rounded-xl"></div>
            <div className="relative p-8">
              <div className="text-center">
                <h1 className="text-4xl md:text-6xl font-bold mb-6">
                  Discover Unique Experiences
                </h1>
                <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-100">
                  Connect with local hosts and immerse yourself in authentic experiences around the world
                </p>
                <div className="flex justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-full px-8 py-3 border border-white/20">
                    <span className="text-lg">Explore Now</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Country Filter */}
          <div className="mb-8">
            <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
              {countries.map((country, index) => (
                <button
                  key={country}
                  onClick={() => setActiveCountry(country)}
                  className={`px-2.5 py-1 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 transform hover:scale-105 whitespace-nowrap ${
                    activeCountry === country
                      ? 'bg-[#327d81] text-white shadow-lg'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  {country}
                </button>
              ))}
            </div>
          </div>

          {/* Heading for selected country */}
          <h3 className="text-lg sm:text-xl font-bold text-[#13294b] mb-3 sm:mb-4">
            {headingText}
          </h3>

          {/* Experiences Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedExperiences && sortedExperiences.length > 0 && sortedExperiences.map((experience) => (
              <Link
                key={experience.id}
                href={`/experiences/${experience.id}`}
                className="group block h-full"
              >
                <div className="bg-white rounded-xl shadow-md overflow-hidden transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1 border border-gray-100 h-full flex flex-col">
                  {/* Image */}
                  <div className="relative h-48 overflow-hidden flex-shrink-0">
                    <Image
                      src={experience.image || "https://via.placeholder.com/400x300"}
                      alt={experience.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://via.placeholder.com/400x300";
                      }}
                    />
                    {/* Price Badge */}
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1">
                      <span className="text-[#327d81] font-semibold text-sm">
                        ${experience.price}
                      </span>
                    </div>
                    {/* Rating Badge */}
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1 flex items-center">
                      <span className="text-yellow-400 text-sm">★</span>
                      <span className="text-gray-700 text-sm ml-1 font-medium">
                        {experience.avgRating?.toFixed(1) || '4.5'}
                      </span>
                    </div>
                    {/* Featured Badge */}
                    {experience.isFeatured && (
                      <span className="absolute bottom-3 left-3 bg-[#327d81] text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        Popular
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-4 flex flex-col flex-grow">
                    <h3 className="text-lg font-semibold text-[#13294b] mb-2 line-clamp-2 group-hover:text-[#327d81] transition-colors">
                      {experience.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-3 line-clamp-3 flex-grow">
                      {experience.description}
                    </p>
                    {/* Packages Dropdown */}
                    {experience.packages && experience.packages.length > 0 && (
                      <div className="mb-3">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Packages:</label>
                        <select className="w-full border rounded px-2 py-1 text-sm">
                          {experience.packages.map(pkg => (
                            <option key={pkg.id} value={pkg.id}>
                              {pkg.name} ({pkg.duration}) - ${pkg.pricePerPerson}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {/* Location and Duration */}
                    <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
                      <div className="flex items-center flex-1 min-w-0">
                        <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="truncate">{experience.locationName}</span>
                      </div>
                      <span className="bg-[#327d81]/10 text-[#327d81] px-2 py-0.5 rounded-full text-xs flex-shrink-0">
                        {experience.duration}
                      </span>
                    </div>

                    {/* Bottom Section */}
                    <div className="mt-auto pt-3 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <span className="text-[#327d81] font-bold text-lg">
                          ${experience.price}
                        </span>
                        <span className="text-gray-500 text-sm">per person</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Load More Button */}
          {hasMore && (
            <div className="text-center mt-8">
              <button
                onClick={loadMoreExperiences}
                disabled={loadingMore}
                className="bg-[#327d81] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#2a6b6f] transition-colors disabled:opacity-50"
              >
                {loadingMore ? 'Loading...' : 'Load More Experiences'}
              </button>
            </div>
          )}

          {/* Empty State */}
          {experiences.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No experiences found</h3>
              <p className="text-gray-500">Check back later for new experiences!</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
} 