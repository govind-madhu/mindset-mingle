'use client';
import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, MapPin, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { useSession } from 'next-auth/react';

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

  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .scrollbar-hide::-webkit-scrollbar {
    display: none;
  }
`;

// Location Filter Component
const LocationFilter = ({ experiences, activeLocation, setActiveLocation }) => {
  const [allLocations, setAllLocations] = useState(['All Locations']);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef(null);

  // Extract unique locations from experiences
  useEffect(() => {
    if (experiences && experiences.length > 0) {
      const locationsSet = new Set();
      experiences.forEach(exp => {
        if (exp.location?.name) {
          locationsSet.add(exp.location.name);
        }
      });
      const uniqueLocations = Array.from(locationsSet).filter(Boolean);
      setAllLocations(['All Locations', ...uniqueLocations]);
    }
  }, [experiences]);

  // Check scroll state
  const checkScrollState = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  // Handle manual scroll with arrows
  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = 200;
      const newScrollLeft = direction === 'left' 
        ? scrollContainerRef.current.scrollLeft - scrollAmount
        : scrollContainerRef.current.scrollLeft + scrollAmount;
      
      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  // Set up scroll listeners
  useEffect(() => {
    checkScrollState();
    const handleScroll = () => checkScrollState();
    const handleResize = () => checkScrollState();
    const container = scrollContainerRef.current;
    
    if (container) {
      container.addEventListener('scroll', handleScroll);
      window.addEventListener('resize', handleResize);
      
      return () => {
        container.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [allLocations]);

  if (allLocations.length <= 1) return null;

  return (
    <div className="flex items-center justify-center mb-4 max-w-4xl mx-auto">
      {/* Left Arrow */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="mr-3 bg-white rounded-full shadow-lg p-2 hover:bg-gray-50 transition-all flex-shrink-0"
          aria-label="Scroll left"
        >
          <ChevronLeft size={20} className="text-gray-600" />
        </button>
      )}

      {/* Scrollable Filter Buttons Container */}
      <div className="overflow-hidden flex-1 max-w-2xl">
        <div 
          ref={scrollContainerRef}
          className="flex space-x-2 overflow-x-auto scrollbar-hide pb-2"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {allLocations.map((location) => (
            <button
              key={location}
              onClick={() => setActiveLocation(location)}
              className={`px-4 py-2.5 rounded-full text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                activeLocation === location
                  ? 'bg-[#13294B] text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {location}
            </button>
          ))}
        </div>
      </div>

      {/* Right Arrow */}
      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="ml-3 bg-white rounded-full shadow-lg p-2 hover:bg-gray-50 transition-all flex-shrink-0"
          aria-label="Scroll right"
        >
          <ChevronRight size={20} className="text-gray-600" />
        </button>
      )}
    </div>
  );
};

// Improved Includes Filter Component
const IncludesFilter = ({ experiences, activeIncludes, setActiveIncludes }) => {
  const [allIncludes, setAllIncludes] = useState(['All']);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef(null);

  // Extract unique includes from experiences
  useEffect(() => {
    if (experiences && experiences.length > 0) {
      const includesSet = new Set();
      experiences.forEach(exp => {
        if (exp.includes && Array.isArray(exp.includes)) {
          exp.includes.forEach(include => includesSet.add(include));
        }
      });
      const uniqueIncludes = Array.from(includesSet).filter(Boolean);
      setAllIncludes(['All', ...uniqueIncludes]);
    }
  }, [experiences]);

  // Check scroll state
  const checkScrollState = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  // Handle manual scroll with arrows
  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = 200;
      const newScrollLeft = direction === 'left' 
        ? scrollContainerRef.current.scrollLeft - scrollAmount
        : scrollContainerRef.current.scrollLeft + scrollAmount;
      
      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  // Set up scroll listeners
  useEffect(() => {
    checkScrollState();
    const handleScroll = () => checkScrollState();
    const handleResize = () => checkScrollState();
    const container = scrollContainerRef.current;
    
    if (container) {
      container.addEventListener('scroll', handleScroll);
      window.addEventListener('resize', handleResize);
      
      return () => {
        container.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [allIncludes]);

  if (allIncludes.length <= 1) return null;

  return (
    <div className="flex items-center justify-center mb-6 max-w-4xl mx-auto">
      {/* Left Arrow */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="mr-3 bg-white rounded-full shadow-lg p-2 hover:bg-gray-50 transition-all flex-shrink-0"
          aria-label="Scroll left"
        >
          <ChevronLeft size={20} className="text-gray-600" />
        </button>
      )}

      {/* Scrollable Filter Buttons Container */}
      <div className="overflow-hidden flex-1 max-w-2xl">
        <div 
          ref={scrollContainerRef}
          className="flex space-x-2 overflow-x-auto scrollbar-hide pb-2"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {allIncludes.map((include) => (
            <button
              key={include}
              onClick={() => setActiveIncludes(include)}
              className={`px-4 py-2.5 rounded-full text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                activeIncludes === include
                  ? 'bg-[#13294B] text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {include}
            </button>
          ))}
        </div>
      </div>

      {/* Right Arrow */}
      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="ml-3 bg-white rounded-full shadow-lg p-2 hover:bg-gray-50 transition-all flex-shrink-0"
          aria-label="Scroll right"
        >
          <ChevronRight size={20} className="text-gray-600" />
        </button>
      )}
    </div>
  );
};

// Sorting Component
const SortFilter = ({ sortBy, setSortBy, location }) => {
  // Get the current location name for display
  const currentLocationName = typeof location === 'string' ? location : location?.name || '';
  
  const sortOptions = [
    { value: 'featured', label: 'Featured First' },
    { value: 'price-low', label: 'Price: Low to High' },
    { value: 'price-high', label: 'Price: High to Low' },
    { value: 'current-location', label: currentLocationName ? `${currentLocationName} First` : 'Current Location First' },
    { value: 'location-asc', label: 'Location: A to Z' },
    { value: 'location-desc', label: 'Location: Z to A' },
    { value: 'title-asc', label: 'Title: A to Z' },
    { value: 'title-desc', label: 'Title: Z to A' }
  ];

  return (
    <div className="flex items-center justify-center mb-6">
      <div className="flex items-center space-x-2">
        <ArrowUpDown size={18} className="text-gray-600" />
        <span className="text-sm font-medium text-gray-700">Sort by:</span>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#13294B] focus:border-transparent bg-white"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default function ExperienceCards({ location = null }) {
  const { data: session, status } = useSession();
  const [experiences, setExperiences] = useState([]);
  const [allExperiences, setAllExperiences] = useState([]); // Store all experiences for filtering
  const [loading, setLoading] = useState(true);
  const [paginationLoading, setPaginationLoading] = useState(false);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeLocation, setActiveLocation] = useState('All Locations');
  const [activeIncludes, setActiveIncludes] = useState('All');
  const [sortBy, setSortBy] = useState(() => {
    // If location prop is provided, default to current-location sorting
    if (location) {
      return 'current-location';
    }
    return 'featured';
  });
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalExperiences, setTotalExperiences] = useState(0);

  const ITEMS_PER_PAGE = 8;

  // Check authentication status and fetch user's saved experiences
  useEffect(() => {
    const checkAuthAndFetchFavorites = async () => {
      try {
        // Check if user is authenticated (NextAuth session or legacy auth)
        const auth = localStorage.getItem('auth');
        const userCookie = document.cookie.split('; ').find(row => row.startsWith('user='));
        const hasNextAuthSession = session && session.user;
        
        if (!auth && !userCookie && !hasNextAuthSession) {
          // User not authenticated
          setIsAuthenticated(false);
          return;
        }

        setIsAuthenticated(true);
        
        const res = await fetch('/api/account/saved');
        if (res.ok) {
          const saved = await res.json();
          const favMap = {};
          saved.forEach(exp => { favMap[exp.id] = true; });
          setFavorites(favMap);
        }
      } catch { }
    };
    
    // Only run auth check when session status is determined
    if (status !== 'loading') {
      checkAuthAndFetchFavorites();
    }
  }, [session, status]);

  // Fetch all experiences initially for filtering
  useEffect(() => {
    const fetchAllExperiences = async () => {
      try {
        // Handle both string and object location props
        let locationParam = '';
        if (typeof location === 'string') {
          locationParam = location;
        } else if (location && location.name) {
          locationParam = location.name;
        }
        console.log('=== FETCH ALL EXPERIENCES ===');
        console.log('Location prop received:', location);
        console.log('Location prop type:', typeof location);
        console.log('Location prop length:', location?.length || 'N/A');
        console.log('Location name extracted:', locationParam);
        console.log('Location name length:', locationParam?.length || 'N/A');
        console.log('Fetching all experiences for Location:', locationParam);
        
        const allExpUrl = `/api/experiences/cards?limit=1000&location=${encodeURIComponent(locationParam)}`;
        console.log('Fetch all experiences URL:', allExpUrl);
        const response = await fetch(allExpUrl); // Fetch all experiences for the specific location
        if (!response.ok) throw new Error('Failed to fetch experiences');
        const data = await response.json();
        console.log('All experiences fetched:', data.experiences?.length || 0);
        setAllExperiences(data.experiences || data);
      } catch (err) {
        console.error('Error fetching all experiences:', err);
      }
    };
    fetchAllExperiences();
  }, [location]);

  // Fetch experiences with pagination
  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        if (isInitialLoad) {
          setLoading(true);
        } else {
          setPaginationLoading(true);
        }
        
        // Use the location prop if provided, otherwise use activeLocation filter
        let locationParam = '';
        if (typeof location === 'string') {
          // If location is a string, use it directly
          locationParam = location;
          console.log('Using location prop (string):', locationParam);
        } else if (location && location.name) {
          // If location prop is an object with name, use the name
          locationParam = location.name;
          console.log('Using location prop (object):', locationParam);
        } else if (activeLocation !== 'All Locations') {
          // Otherwise use the active location filter
          locationParam = activeLocation;
          console.log('Using active location filter:', locationParam);
        }
        
        const includesParam = activeIncludes === 'All' ? '' : activeIncludes;
        console.log('=== FRONTEND API CALL ===');
        console.log('Location prop received:', location);
        console.log('Location prop type:', typeof location);
        console.log('Location prop length:', location?.length || 'N/A');
        console.log('Location parameter being sent to API:', locationParam);
        console.log('Location parameter length:', locationParam?.length || 'N/A');
        console.log('Includes parameter:', includesParam);
        console.log('Page:', currentPage);
        
        if (locationParam) {
          console.log(`✅ FILTERING: Will show only "${locationParam}" experiences`);
        } else {
          console.log('✅ NO FILTER: Will show all experiences');
        }
        
        const apiUrl = `/api/experiences/cards?page=${currentPage}&limit=${ITEMS_PER_PAGE}&location=${encodeURIComponent(locationParam)}&includes=${encodeURIComponent(includesParam)}`;
        console.log('Full API URL:', apiUrl);
        
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error('Failed to fetch experiences');

        const data = await response.json();
        console.log('=== API RESPONSE ===');
        console.log('Total experiences in response:', data.total);
        console.log('Experiences returned for this page:', data.experiences?.length || 0);
        console.log('Sample experience locations:', data.experiences?.slice(0, 2).map(exp => ({
          title: exp.title,
          location: exp.location?.name,
          country: exp.country?.name
        })));
        setExperiences(data.experiences || data);
        setTotalExperiences(data.total || (data.experiences || data).length);
        setTotalPages(Math.ceil((data.total || (data.experiences || data).length) / ITEMS_PER_PAGE));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setPaginationLoading(false);
        setIsInitialLoad(false);
      }
    };

    fetchExperiences();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, activeLocation, activeIncludes, currentPage]);

  // Reset page on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [location, activeLocation, activeIncludes, sortBy]);

  // Instant sorting - no loading state needed
  // Removed sorting state management for immediate response

  const toggleFavorite = async (id) => {
    // Check authentication - check localStorage, cookie, and NextAuth session
    const auth = localStorage.getItem('auth');
    const userCookie = document.cookie.split('; ').find(row => row.startsWith('user='));
    const hasNextAuthSession = session && session.user;
    
    if (!auth && !userCookie && !hasNextAuthSession) {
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
// Removed redundant client-side filtering since we now handle it server-side



  const sortedExperiences = React.useMemo(() => {
    const sorted = [...experiences].sort((a, b) => {
      switch (sortBy) {
        case 'featured':
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          return a.price - b.price;
        
        case 'price-low':
          return a.price - b.price;
        
        case 'price-high':
          return b.price - a.price;
        
        case 'current-location':
          // Get the target location from props
          const currentTargetLocation = typeof location === 'string' ? location : location?.name || '';
          
          if (currentTargetLocation) {
            const aMatchesCurrent = (a.location?.name || '').toLowerCase() === currentTargetLocation.toLowerCase();
            const bMatchesCurrent = (b.location?.name || '').toLowerCase() === currentTargetLocation.toLowerCase();
            
            // Prioritize current location experiences first
            if (aMatchesCurrent && !bMatchesCurrent) return -1;
            if (!aMatchesCurrent && bMatchesCurrent) return 1;
            
            // Within current location, sort by featured status, then price
            if (aMatchesCurrent && bMatchesCurrent) {
              if (a.isFeatured && !b.isFeatured) return -1;
              if (!a.isFeatured && b.isFeatured) return 1;
              return a.price - b.price;
            }
            
            // For non-current location experiences, sort by featured status, then price
            if (a.isFeatured && !b.isFeatured) return -1;
            if (!a.isFeatured && b.isFeatured) return 1;
            return a.price - b.price;
          }
          
          // Fallback to featured first if no location prop
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          return a.price - b.price;
        
        case 'location-asc':
          // Get the target location from props
          const targetLocation = typeof location === 'string' ? location : location?.name || '';
          
          const locationA = a.location?.name || '';
          const locationB = b.location?.name || '';
          
          // If we have a target location, prioritize experiences from that location
          if (targetLocation) {
            const aMatches = locationA.toLowerCase() === targetLocation.toLowerCase();
            const bMatches = locationB.toLowerCase() === targetLocation.toLowerCase();
            
            if (aMatches && !bMatches) return -1;
            if (!aMatches && bMatches) return 1;
          }
          
          // Then sort alphabetically
          return locationA.localeCompare(locationB);
        
        case 'location-desc':
          // Get the target location from props
          const targetLocation2 = typeof location === 'string' ? location : location?.name || '';
          
          const locationA2 = a.location?.name || '';
          const locationB2 = b.location?.name || '';
          
          // If we have a target location, prioritize experiences from that location
          if (targetLocation2) {
            const aMatches2 = locationA2.toLowerCase() === targetLocation2.toLowerCase();
            const bMatches2 = locationB2.toLowerCase() === targetLocation2.toLowerCase();
            
            if (aMatches2 && !bMatches2) return -1;
            if (!aMatches2 && bMatches2) return 1;
          }
          
          // Then sort alphabetically in reverse
          return locationB2.localeCompare(locationA2);
        
        case 'title-asc':
          return a.title.localeCompare(b.title);
        
        case 'title-desc':
          return b.title.localeCompare(a.title);
        
        default:
          return 0;
      }
    });
    
    return sorted;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experiences, sortBy]);

  const goToPage = (page) => {
    setCurrentPage(page);
  };

  return (
    <div className="relative w-full bg-white px-3 md:px-6 py-6 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: animations }} />
      
      {/* Heading */}
      <h3 className="text-lg sm:text-3xl font-bold text-[#13294B] mb-3 text-center">Features Tours & Experiences</h3>
      <p className='text-center text-[#13294B] text-gray-600 text-sm mb-4'>Handpicked experiences that showcase the best of what our city has to offer.</p>

      {/* Includes Filter */}
      <IncludesFilter 
        experiences={allExperiences}
        activeIncludes={activeIncludes}
        setActiveIncludes={setActiveIncludes}
      />

      {/* Sort Filter */}
      {/* <SortFilter 
        sortBy={sortBy}
        setSortBy={setSortBy}
        location={location}
      /> */}

      {/* Grid 3x3 */}
      <>
        {/* Cards/skeleton area */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6 mb-8 justify-center">
          {(isInitialLoad && loading) || paginationLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="relative overflow-hidden rounded-2xl shadow-md">
                  <div className="h-50 sm:h-[18rem] bg-gray-200 animate-pulse" />
                </div>
              ))
            : !loading && !paginationLoading && sortedExperiences.length === 0
              ? (
                <div className="col-span-full text-center py-12 text-gray-500">No experiences found.</div>
              )
              : (
                sortedExperiences.map((exp) => (
                  <Link key={exp.id} href={`/experiences/${exp.id}`} passHref legacyBehavior>
                    <a className="relative block overflow-hidden rounded-2xl shadow-md card-hover border border-transparent hover:border-[#0C8CE9]/30">
                      {/* Image */}
                      <div className="relative h-64 sm:h-[18rem]">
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
                        {/* Favorite heart - only show for authenticated users */}
                        {isAuthenticated && (
                          <button
                            onClick={(e) => { e.preventDefault(); toggleFavorite(exp.id); }}
                            className="absolute top-3 right-3 rounded-full p-1.5 bg-transparent  text-white"
                          >
                            <Heart
                              size={28}
                              className="drop-shadow"
                              fill={favorites[exp.id] ? '#e53e3e' : 'none'}
                              strokeWidth={3}
                              color={favorites[exp.id] ? '#e53e3e' : '#ffffff'}
                            />
                          </button>
                        )}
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

        {/* Simple Pagination (1, 2, 3) */}
        {totalPages > 1 && !loading && !paginationLoading && (
          <div className="flex justify-center space-x-2">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => goToPage(i + 1)}
                disabled={paginationLoading}
                className={`px-4 py-2 rounded-full text-sm font-medium pagination-button ${
                  currentPage === i + 1
                    ? 'bg-[#13294B] text-white shadow'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } ${paginationLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}

        {/* Info */}
        {!loading && !paginationLoading && totalExperiences > 0 && (
          <div className="text-center mt-4 text-sm text-gray-600">
            Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalExperiences)} of {totalExperiences} experiences
          </div>
        )}
      </>
    </div>
  );
}