// 'use client';
// import React, { useState, useEffect, useRef } from 'react';
// import Image from 'next/image';
// import Link from 'next/link';
// import { Heart, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';

// // Simple hover effects CSS
// const animations = `
//   .card-hover {
//     transition: all 0.3s ease;
//   }
  
//   .card-hover:hover {
//     transform: translateY(-4px);
//     box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
//   }
  
//   .button-hover {
//     transition: all 0.2s ease;
//   }
  
//   .button-hover:hover {
//     transform: scale(1.05);
//   }

//   .pagination-button {
//     transition: all 0.2s ease;
//   }
  
//   .pagination-button:hover {
//     transform: translateY(-1px);
//   }

//   .scrollbar-hide {
//     -ms-overflow-style: none;
//     scrollbar-width: none;
//   }
//   .scrollbar-hide::-webkit-scrollbar {
//     display: none;
//   }
// `;

// // Improved Includes Filter Component with both manual scroll and arrow controls
// const IncludesFilter = ({ experiences, activeIncludes, setActiveIncludes }) => {
//   const [allIncludes, setAllIncludes] = useState(['All']);
//   const [canScrollLeft, setCanScrollLeft] = useState(false);
//   const [canScrollRight, setCanScrollRight] = useState(false);
//   const scrollContainerRef = useRef(null);

//   // Extract unique includes from experiences
//   useEffect(() => {
//     if (experiences && experiences.length > 0) {
//       const includesSet = new Set();
//       experiences.forEach(exp => {
//         if (exp.includes && Array.isArray(exp.includes)) {
//           exp.includes.forEach(include => includesSet.add(include));
//         }
//       });
//       const uniqueIncludes = Array.from(includesSet).filter(Boolean);
//       setAllIncludes(['All', ...uniqueIncludes]);
//     }
//   }, [experiences]);

//   // Check scroll state
//   const checkScrollState = () => {
//     if (scrollContainerRef.current) {
//       const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
//       setCanScrollLeft(scrollLeft > 0);
//       setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
//     }
//   };

//   // Handle manual scroll with arrows
//   const scroll = (direction) => {
//     if (scrollContainerRef.current) {
//       const scrollAmount = 200; // Adjust scroll amount as needed
//       const newScrollLeft = direction === 'left' 
//         ? scrollContainerRef.current.scrollLeft - scrollAmount
//         : scrollContainerRef.current.scrollLeft + scrollAmount;
      
//       scrollContainerRef.current.scrollTo({
//         left: newScrollLeft,
//         behavior: 'smooth'
//       });
//     }
//   };

//   // Set up scroll listeners
//   useEffect(() => {
//     checkScrollState();
//     const handleScroll = () => checkScrollState();
//     const handleResize = () => checkScrollState();
//     const container = scrollContainerRef.current;
    
//     if (container) {
//       container.addEventListener('scroll', handleScroll);
//       window.addEventListener('resize', handleResize);
      
//       return () => {
//         container.removeEventListener('scroll', handleScroll);
//         window.removeEventListener('resize', handleResize);
//       };
//     }
//   }, [allIncludes]);

//   if (allIncludes.length <= 1) return null;

//   return (
//     <div className="flex items-center justify-center mb-6 max-w-4xl mx-auto">
//       {/* Left Arrow */}
//       {canScrollLeft && (
//         <button
//           onClick={() => scroll('left')}
//           className="mr-3 bg-white rounded-full shadow-lg p-2 hover:bg-gray-50 transition-all flex-shrink-0"
//           aria-label="Scroll left"
//         >
//           <ChevronLeft size={20} className="text-gray-600" />
//         </button>
//       )}

//       {/* Scrollable Filter Buttons Container */}
//       <div className="overflow-hidden flex-1 max-w-2xl">
//         <div 
//           ref={scrollContainerRef}
//           className="flex space-x-2 overflow-x-auto scrollbar-hide pb-2"
//           style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
//         >
//           {allIncludes.map((include) => (
//             <button
//               key={include}
//               onClick={() => setActiveIncludes(include)}
//               className={`px-4 py-2.5 rounded-full text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
//                 activeIncludes === include
//                   ? 'bg-[#13294B] text-white shadow-md'
//                   : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
//               }`}
//             >
//               {include}
//             </button>
//           ))}
//         </div>
//       </div>

//       {/* Right Arrow */}
//       {canScrollRight && (
//         <button
//           onClick={() => scroll('right')}
//           className="ml-3 bg-white rounded-full shadow-lg p-2 hover:bg-gray-50 transition-all flex-shrink-0"
//           aria-label="Scroll right"
//         >
//           <ChevronRight size={20} className="text-gray-600" />
//         </button>
//       )}
//     </div>
//   );
// };

// export default function ExperienceCards() {
//   const [experiences, setExperiences] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [favorites, setFavorites] = useState({});
//   const [activeCountry, setActiveCountry] = useState('All Countries');
//   const [activeIncludes, setActiveIncludes] = useState('All');
//   const [countryTabs, setCountryTabs] = useState(['All Countries']);
//   const [isInitialLoad, setIsInitialLoad] = useState(true);
//   const [currentPage, setCurrentPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [totalExperiences, setTotalExperiences] = useState(0);

//   const ITEMS_PER_PAGE = 9;

//   // Fetch user's saved experiences
//   useEffect(() => {
//     const fetchFavorites = async () => {
//       try {
//         const res = await fetch('/api/account/saved');
//         if (res.ok) {
//           const saved = await res.json();
//           const favMap = {};
//           saved.forEach(exp => { favMap[exp.id] = true; });
//           setFavorites(favMap);
//         }
//       } catch { }
//     };
//     fetchFavorites();
//   }, []);

//   // Fetch experiences
//   useEffect(() => {
//     const fetchExperiences = async () => {
//       try {
//         if (isInitialLoad) {
//           setLoading(true);
//         }
//         const countryParam = activeCountry === 'All Countries' ? '' : activeCountry;
//         const includesParam = activeIncludes === 'All' ? '' : activeIncludes;
        
//         const response = await fetch(`/api/experiences/cards?page=${currentPage}&limit=${ITEMS_PER_PAGE}&country=${countryParam}&includes=${includesParam}`);
//         if (!response.ok) throw new Error('Failed to fetch experiences');

//         const data = await response.json();
//         setExperiences(data.experiences || data);
//         setTotalExperiences(data.total || (data.experiences || data).length);
//         setTotalPages(Math.ceil((data.total || (data.experiences || data).length) / ITEMS_PER_PAGE));
//       } catch (err) {
//         setError(err.message);
//       } finally {
//         setLoading(false);
//         setIsInitialLoad(false);
//       }
//     };

//     fetchExperiences();
//   }, [activeCountry, activeIncludes, currentPage]);

//   // Fetch all countries (for tabs) once
//   useEffect(() => {
//     const fetchCountries = async () => {
//       try {
//         const res = await fetch('/api/countries-with-locations');
//         if (!res.ok) return;
//         const json = await res.json();
//         const list = Array.isArray(json) ? json : (Array.isArray(json.countries) ? json.countries : []);
//         const names = list
//           .map((c) => c?.name)
//           .filter(Boolean);
//         const uniqueNames = Array.from(new Set(names));
//         setCountryTabs(['All Countries', ...uniqueNames]);
//       } catch {}
//     };
//     fetchCountries();
//   }, []);

//   // Reset page on filter change
//   useEffect(() => {
//     setCurrentPage(1);
//   }, [activeCountry, activeIncludes]);

//   const toggleFavorite = async (id) => {
//     const auth = localStorage.getItem('auth');
//     if (!auth) {
//       window.location.href = '/auth/login?callbackUrl=' + encodeURIComponent(window.location.pathname);
//       return;
//     }

//     setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));

//     if (!favorites[id]) {
//       await fetch('/api/account/saved', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ experienceId: id }),
//       });
//     } else {
//       await fetch('/api/account/saved', {
//         method: 'DELETE',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ experienceId: id }),
//       });
//     }

//     try {
//       const res = await fetch('/api/account/saved');
//       if (res.ok) {
//         const saved = await res.json();
//         const favMap = {};
//         saved.forEach(exp => { favMap[exp.id] = true; });
//         setFavorites(favMap);
//       }
//     } catch { }
//   };

//   const countries = countryTabs;

//   const sortedExperiences = React.useMemo(() => {
//     return [...experiences].sort((a, b) => {
//       if (a.isFeatured && !b.isFeatured) return -1;
//       if (!a.isFeatured && b.isFeatured) return 1;
//       return a.price - b.price;
//     });
//   }, [experiences]);

//   const goToPage = (page) => {
//     setCurrentPage(page);
//     // window.scrollTo({ top: 0, behavior: 'smooth' });
//   };

//   return (
//     <div className="relative w-full bg-white px-3 md:px-6 py-6 overflow-hidden">
//       <style dangerouslySetInnerHTML={{ __html: animations }} />
      
//       {/* Heading */}
//       <h3 className="text-lg sm:text-3xl font-bold text-[#13294B] mb-3 text-center">Features Tours & Experiences</h3>
//       <p className='text-center text-[#13294B] text-gray-600 text-sm mb-4'>Handpicked experiences that showcase the best of what our city has to offer.</p>
      
//       {/* Includes Filter */}
//       <IncludesFilter 
//         experiences={experiences}
//         activeIncludes={activeIncludes}
//         setActiveIncludes={setActiveIncludes}
//       />

//       {/* Grid 3x3 */}
//       <>
//         {/* Cards/skeleton area */}
//         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8 justify-center">
//           {(isInitialLoad && loading)
//             ? Array.from({ length: 9 }).map((_, i) => (
//                 <div key={i} className="relative overflow-hidden rounded-2xl shadow-md">
//                   <div className="h-64 sm:h-[25rem] bg-gray-200 animate-pulse" />
//                 </div>
//               ))
//             : sortedExperiences.length === 0
//               ? (
//                 <div className="col-span-full text-center py-12 text-gray-500">No experiences found.</div>
//               )
//               : (
//                 sortedExperiences.map((exp) => (
//                   <Link key={exp.id} href={`/experiences/${exp.id}`} passHref legacyBehavior>
//                     <a className="relative block overflow-hidden rounded-2xl shadow-md card-hover border border-transparent hover:border-[#0C8CE9]/30">
//                       {/* Image */}
//                       <div className="relative h-64 sm:h-[25rem]">
//                         <Image
//                           src={exp.image || "/images/experiences/placeholder.jpg"}
//                           alt={exp.title}
//                           fill
//                           className="object-cover"
//                         />
//                         {/* Gradient overlay */}
//                         <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
//                         {/* Top-left tags */}
//                         <div className="absolute top-3 left-3 flex gap-2">
//                           {(exp.includes && exp.includes.length > 0
//                             ? exp.includes.slice(0, 2)
//                             : [exp.category].filter(Boolean)
//                           ).map((tag) => (
//                             <span
//                               key={tag}
//                               className="px-2 py-1 rounded-full text-[11px] font-medium text-white/95 bg-transparent border border-white "
//                             >
//                               {tag}
//                             </span>
//                           ))}
//                         </div>
//                         {/* Favorite heart */}
//                         <button
//                           onClick={(e) => { e.preventDefault(); toggleFavorite(exp.id); }}
//                           className="absolute top-3 right-3 rounded-full p-1.5 bg-transparent  text-white"
//                         >
//                           <Heart
//                             size={28}
//                             className="drop-shadow"
//                             fill="none"
//                             strokeWidth={3}
//                             color={favorites[exp.id] ? '#e53e3e' : '#ffffff'}
//                           />
//                         </button>
//                         {/* Bottom content overlay */}
//                         <div className="absolute inset-x-0 bottom-0 p-4">
//                           <h3 className="text-white text-base sm:text-lg font-semibold mb-1 line-clamp-1">
//                             {exp.title}
//                           </h3>
//                           <p className="text-white/85 text-xs sm:text-sm line-clamp-2">
//                             {exp.description}
//                           </p>
//                           <div className="mt-3 flex items-end justify-between">
//                             <div className="flex items-center text-white text-xs sm:text-sm truncate max-w-[65%]">
//                               <MapPin size={14} className="mr-1.5 opacity-90" />
//                               <span className="truncate">
//                                 {exp.location?.name}{exp.location?.name && exp.country?.name ? ', ' : ''}{exp.country?.name}
//                               </span>
//                             </div>
//                             <div className="text-right text-white">
//                               <div className="text-[10px] sm:text-xs opacity-90 leading-tight">Starts at</div>
//                               <div className="text-sm sm:text-base font-semibold leading-tight">₹{exp.price}</div>
//                             </div>
//                           </div>
//                         </div>
//                       </div>
//                     </a>
//                   </Link>
//                 ))
//               )}
//         </div>

//         {/* Error notice below grid but keep heading/tabs visible */}
//         {!loading && error && (
//           <div className="text-center text-red-600 mb-4">{error}</div>
//         )}

//         {/* Simple Pagination (1, 2, 3) */}
//         {totalPages > 1 && (
//           <div className="flex justify-center space-x-2">
//             {Array.from({ length: totalPages }, (_, i) => (
//               <button
//                 key={i + 1}
//                 onClick={() => goToPage(i + 1)}
//                 className={`px-4 py-2 rounded-full text-sm font-medium pagination-button ${
//                   currentPage === i + 1
//                     ? 'bg-[#13294B] text-white shadow'
//                     : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
//                 }`}
//               >
//                 {i + 1}
//               </button>
//             ))}
//           </div>
//         )}

//         {/* Info */}
//         {!loading && totalExperiences > 0 && (
//           <div className="text-center mt-4 text-sm text-gray-600">
//             Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalExperiences)} of {totalExperiences} experiences
//           </div>
//         )}
//       </>
//     </div>
//   );
// }
'use client';
import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';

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

export default function ExperienceCards({ country = null }) {
  const [experiences, setExperiences] = useState([]);
  const [allExperiences, setAllExperiences] = useState([]); // Store all experiences for filtering
  const [loading, setLoading] = useState(true);
  const [paginationLoading, setPaginationLoading] = useState(false);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState({});
  const [activeLocation, setActiveLocation] = useState('All Locations');
  const [activeIncludes, setActiveIncludes] = useState('All');
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalExperiences, setTotalExperiences] = useState(0);

  const ITEMS_PER_PAGE = 9;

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

  // Fetch all experiences initially for filtering
  useEffect(() => {
    const fetchAllExperiences = async () => {
      try {
        const countryParam = country ? country : '';
        const response = await fetch(`/api/experiences/cards?limit=1000&country=${countryParam}`); // Fetch all experiences for the specific country
        if (!response.ok) throw new Error('Failed to fetch experiences');
        const data = await response.json();
        setAllExperiences(data.experiences || data);
      } catch (err) {
        console.error('Error fetching all experiences:', err);
      }
    };
    fetchAllExperiences();
  }, [country]);

  // Fetch experiences with pagination
  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        if (isInitialLoad) {
          setLoading(true);
        } else {
          setPaginationLoading(true);
        }
        
        const countryParam = country ? country : '';
        const locationParam = activeLocation === 'All Locations' ? '' : activeLocation;
        const includesParam = activeIncludes === 'All' ? '' : activeIncludes;
        
        const response = await fetch(`/api/experiences/cards?page=${currentPage}&limit=${ITEMS_PER_PAGE}&country=${countryParam}&location=${locationParam}&includes=${includesParam}`);
        if (!response.ok) throw new Error('Failed to fetch experiences');

        const data = await response.json();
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
  }, [country, activeLocation, activeIncludes, currentPage]);

  // Reset page on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [country, activeLocation, activeIncludes]);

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

  const sortedExperiences = React.useMemo(() => {
    return [...experiences].sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return a.price - b.price;
    });
  }, [experiences]);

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

      {/* Grid 3x3 */}
      <>
        {/* Cards/skeleton area */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8 justify-center">
          {(isInitialLoad && loading) || paginationLoading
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
        {!loading && !paginationLoading && error && (
          <div className="text-center text-red-600 mb-4">{error}</div>
        )}

        {/* Simple Pagination (1, 2, 3) */}
        {totalPages > 1 && !loading && (
          <div className="flex justify-center space-x-2">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => goToPage(i + 1)}
                disabled={paginationLoading}
                className={`px-4 py-2 rounded-full text-sm font-medium pagination-button transition-all ${
                  currentPage === i + 1
                    ? 'bg-[#13294B] text-white shadow'
                    : paginationLoading 
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {paginationLoading && currentPage !== i + 1 ? (
                  <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mx-1"></div>
                ) : (
                  i + 1
                )}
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

        {/* Loading indicator during pagination */}
        {paginationLoading && (
          <div className="text-center mt-4 text-sm text-gray-600">
            <div className="inline-flex items-center">
              <div className="w-4 h-4 border-2 border-gray-300 border-t-[#13294B] rounded-full animate-spin mr-2"></div>
              Loading experiences...
            </div>
          </div>
        )}
      </>
    </div>
  );
}