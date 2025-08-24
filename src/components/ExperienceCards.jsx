'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, MapPin } from 'lucide-react';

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

  .pagination-button {
    transition: all 0.2s ease;
  }
  
  .pagination-button:hover {
    transform: translateY(-1px);
  }
`;

export default function ExperienceCards() {
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState({});
  const [activeCountry, setActiveCountry] = useState('All Countries');
  const [countryTabs, setCountryTabs] = useState(['All Countries']);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalExperiences, setTotalExperiences] = useState(0);

  const ITEMS_PER_PAGE = 9; // ✅ always 3x3

  // Fetch user's saved experiences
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
      } catch { }
    };
    fetchFavorites();
  }, []);

  // Fetch experiences
  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        if (isInitialLoad) {
          setLoading(true);
        }
        const countryParam = activeCountry === 'All Countries' ? '' : activeCountry;
        const response = await fetch(`/api/experiences/cards?page=${currentPage}&limit=${ITEMS_PER_PAGE}&country=${countryParam}`);
        if (!response.ok) throw new Error('Failed to fetch experiences');

        const data = await response.json();
        setExperiences(data.experiences || data);
        setTotalExperiences(data.total || (data.experiences || data).length);
        setTotalPages(Math.ceil((data.total || (data.experiences || data).length) / ITEMS_PER_PAGE));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setIsInitialLoad(false);
      }
    };

    fetchExperiences();
  }, [activeCountry, currentPage]);

  // Fetch all countries (for tabs) once
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const res = await fetch('/api/countries-with-locations');
        if (!res.ok) return;
        const json = await res.json();
        // Support both shapes: array or { countries: [...] }
        const list = Array.isArray(json) ? json : (Array.isArray(json.countries) ? json.countries : []);
        const names = list
          .map((c) => c?.name)
          .filter(Boolean);
        const uniqueNames = Array.from(new Set(names));
        setCountryTabs(['All Countries', ...uniqueNames]);
      } catch {}
    };
    fetchCountries();
  }, []);

  // Reset page on country change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCountry]);

  const toggleFavorite = async (id) => {
    const auth = localStorage.getItem('auth');
    if (!auth) {
      window.location.href = '/auth/login?callbackUrl=' + encodeURIComponent(window.location.pathname);
      return;
    }

    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));

    if (!favorites[id]) {
      await fetch('/api/account/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experienceId: id }),
      });
    } else {
      await fetch('/api/account/saved', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experienceId: id }),
      });
    }

    try {
      const res = await fetch('/api/account/saved');
      if (res.ok) {
        const saved = await res.json();
        const favMap = {};
        saved.forEach(exp => { favMap[exp.id] = true; });
        setFavorites(favMap);
      }
    } catch { }
  };

  // Use the fetched country list for tabs so they always remain visible
  const countries = countryTabs;

  const sortedExperiences = React.useMemo(() => {
    return [...experiences].sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return a.price - b.price;
    });
  }, [experiences]);

  const goToPage = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Note: We intentionally do NOT early-return on loading/error so the
  // heading and tabs remain visible. We render those states in the grid area.

  return (
    <div className="relative w-full bg-white px-3 md:px-6 py-6 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: animations }} />
      {/* Heading */}
      <h3 className="text-lg sm:text-3xl font-bold text-[#13294B] mb-3 text-center">Features Tours & Experiences</h3>
      <p className='text-center text-[#13294B] text-gray-600 text-sm mb-4'>Handpicked experiences that showcase the best of what our city has to offer.</p>
      {/* Country Tabs */}
      <div className="flex flex-wrap md:flex-nowrap space-x-2 overflow-x-auto md:overflow-visible mb-6 scrollbar-hide justify-center">
        {countries.map((country) => (
          <button
            key={country}
            onClick={() => setActiveCountry(country)}
            className={`px-3 py-2.5 rounded-full text-sm font-medium transition-all ${activeCountry === country
                ? 'bg-[#13294B] text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
          >
            {country}
          </button>
        ))}
      </div>



      {/* ✅ Grid 3x3 */}
      <>
        {/* Cards/skeleton area */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8 justify-center">
          {(isInitialLoad && loading)
            ? Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="relative overflow-hidden rounded-2xl shadow-md">
                  <div className="h-64 sm:h-[25rem] bg-gray-200 animate-pulse" />
                </div>
              ))
            : sortedExperiences.length === 0
              ? (
                <div className="col-span-full text-center py-12 text-gray-500">No experiences found.</div>
              )
              : (
                sortedExperiences.map((exp) => (
                  <Link key={exp.id} href={`/experiences/${exp.id}`} passHref legacyBehavior>
                    <a className="relative block overflow-hidden rounded-2xl shadow-md card-hover border border-transparent hover:border-[#0C8CE9]/30">
                      {/* Image */}
                      <div className="relative h-64 sm:h-[25rem]">
                        <Image
                          src={exp.image || "/images/experiences/placeholder.jpg"}
                          alt={exp.title}
                          fill
                          className="object-cover"
                        />
                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                        {/* Top-left tags */}
                        <div className="absolute top-3 left-3 flex gap-2">
                          {(exp.includes && exp.includes.length > 0
                            ? exp.includes.slice(0, 2)
                            : [exp.category].filter(Boolean)
                          ).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-1 rounded-full text-[11px] font-medium text-white/95 bg-transparent border border-white "
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        {/* Favorite heart */}
                        <button
                          onClick={(e) => { e.preventDefault(); toggleFavorite(exp.id); }}
                          className="absolute top-3 right-3 rounded-full p-1.5 bg-transparent  text-white"
                        >
                          <Heart
                            size={28}
                            className="drop-shadow"
                            fill="none"
                            strokeWidth={3}
                            color={favorites[exp.id] ? '#e53e3e' : '#ffffff'}
                          />
                        </button>
                        {/* Bottom content overlay */}
                        <div className="absolute inset-x-0 bottom-0 p-4">
                          <h3 className="text-white text-base sm:text-lg font-semibold mb-1 line-clamp-1">
                            {exp.title}
                          </h3>
                          <p className="text-white/85 text-xs sm:text-sm line-clamp-2">
                            {exp.description}
                          </p>
                          <div className="mt-3 flex items-end justify-between">
                            <div className="flex items-center text-white text-xs sm:text-sm truncate max-w-[65%]">
                              <MapPin size={14} className="mr-1.5 opacity-90" />
                              <span className="truncate">
                                {exp.location?.name}{exp.location?.name && exp.country?.name ? ', ' : ''}{exp.country?.name}
                              </span>
                            </div>
                            <div className="text-right text-white">
                                                            <div className="text-[10px] sm:text-xs opacity-90 leading-tight">Starts at</div>
                              <div className="text-sm sm:text-base font-semibold leading-tight">₹{exp.price}</div>

                            </div>
                          </div>
                        </div>
                      </div>
                    </a>
                  </Link>
                ))
              )}
        </div>

        {/* Error notice below grid but keep heading/tabs visible */}
        {!loading && error && (
          <div className="text-center text-red-600 mb-4">{error}</div>
        )}

        {/* ✅ Simple Pagination (1, 2, 3) */}
        {totalPages > 1 && (
          <div className="flex justify-center space-x-2">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => goToPage(i + 1)}
                className={`px-4 py-2 rounded-full text-sm font-medium pagination-button ${
                  currentPage === i + 1
                    ? 'bg-[#13294B] text-white shadow'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
                
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}

        {/* Info */}
        {!loading && totalExperiences > 0 && (
          <div className="text-center mt-4 text-sm text-gray-600">
            Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalExperiences)} of {totalExperiences} experiences
          </div>
        )}
      </>
    </div>
  );
}
