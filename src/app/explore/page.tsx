"use client"
import Navigation from "@/components/Navigation";
import React, { useState, useEffect } from "react";
import { CURRENCY_SYMBOL } from "@/lib/constants";

// Custom animations
const animations = `
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  
  @keyframes slideUp {
    from { 
      opacity: 0; 
      transform: translateY(30px); 
    }
    to { 
      opacity: 1; 
      transform: translateY(0); 
    }
  }
  
  .animate-fade-in {
    animation: fadeIn 0.8s ease-out;
  }
  
  .animate-slide-up {
    animation: slideUp 0.8s ease-out;
  }
`;

const tabs = [
  "All",
  "Experiences",
  "Events",
  "Cultural",
  "Culinary",
  "Adventure",
  "Art",
  "Wellness",
];



export default function HomeExplorePage() {
  const [activeTab, setActiveTab] = useState("All");
  const [experiences, setExperiences] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch experiences (without pagination)
        const experiencesResponse = await fetch('/api/experiences');
        const experiencesData = await experiencesResponse.json();
        
        // Fetch events
        const eventsResponse = await fetch('/api/events/upcoming?page=1&limit=20');
        const eventsData = await eventsResponse.json();
        
        setExperiences(experiencesData || []);
        setEvents(eventsData.events || eventsData || []);
      } catch (err: any) {
        setError(err?.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Combine and filter data based on active tab
  const allItems = React.useMemo(() => {
    const combined = [
      ...experiences.map(exp => ({
        ...exp,
        type: 'experience',
        badges: [exp.category, exp.isFeatured ? 'Featured' : null].filter(Boolean),
        cta: 'Book Experience',
        rating: exp.avgRating || 0,
        reviews: exp.reviewCount || 0,
        price: exp.price === 0 ? 'Free' : `${CURRENCY_SYMBOL}${exp.price}`,
        location: exp.locationName || `${exp.location?.name}, ${exp.country?.name}`,
        duration: exp.duration,
        image: exp.imageUrl
      })),
      ...events.map(event => ({
        ...event,
        type: 'event',
        badges: [event.type, event.status === 'ACTIVE' ? 'Active' : null].filter(Boolean),
        cta: 'Join Event',
        rating: 4.5, // Default rating for events
        reviews: 0, // Default reviews for events
        price: event.price === 0 ? 'Free' : `${CURRENCY_SYMBOL}${event.price}`,
        location: event.location?.name || 'Location TBD',
        duration: '2-3 hours', // Default duration for events
        image: event.imageUrl
      }))
    ];
    
    return combined;
  }, [experiences, events]);

  const filteredItems = React.useMemo(() => {
    if (activeTab === "All") return allItems;
    if (activeTab === "Experiences") return allItems.filter(item => item.type === 'experience');
    if (activeTab === "Events") return allItems.filter(item => item.type === 'event');
    
    // Filter by category for other tabs
    return allItems.filter(item => 
      item.badges.some((badge: string) => 
        badge && badge.toLowerCase().includes(activeTab.toLowerCase())
      )
    );
  }, [allItems, activeTab]);

  return (
    <div style={{ height: "100vh" }}>
      <style dangerouslySetInnerHTML={{ __html: animations }} />
      <div className="relative z-50"><Navigation />
      </div>
      <div className="px-2 py-4 sm:px-3 sm:py-25 max-w-7xl mx-auto pt-20 relative z-10">

        {/* Title */}
        <h2 className="text-4xl font-bold text-center my-3 sm:my-5 animate-fade-in">
          Explore Unique Experiences
        </h2>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 mb-4 sm:mb-5 max-w-3xl mx-auto animate-slide-up">
          <input
            placeholder="Search experiences..."
            className="flex-1 border border-gray-300 rounded-md px-2.5 py-1.5 text-sm focus:ring focus:ring-teal-400 transition-all duration-300 hover:border-teal-400"
          />
          <input
            placeholder="Where to?"
            className="flex-1 border border-gray-300 rounded-md px-2.5 py-1.5 text-sm focus:ring focus:ring-teal-400 transition-all duration-300 hover:border-teal-400"
          />
          <button className="bg-teal-500 text-white px-3 py-1.5 rounded-md text-sm hover:bg-teal-600 transition-all duration-300 transform hover:scale-105">
            Filters
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mb-4 animate-slide-up">
          {tabs.map((tab, index) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1 rounded-full text-xs sm:text-sm transition-all duration-300 transform hover:scale-105 ${activeTab === tab
                  ? "bg-teal-500 text-white shadow-lg"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Sort Dropdown */}
        <div className="flex justify-end mb-2 sm:mb-3 px-2">
          <select className="border border-gray-300 rounded px-2 py-1 text-xs sm:text-sm w-48 sm:w-40">
            <option>Relevance</option>
            <option>Price: Low to High</option>
            <option>Price: High to Low</option>
            <option>Top Rated</option>
          </select>
        </div>


        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 px-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="border rounded-lg overflow-hidden shadow-sm animate-pulse">
                <div className="h-36 sm:h-40 bg-gray-200"></div>
                <div className="p-2.5 sm:p-3 space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-teal-500 text-white px-6 py-2 rounded-lg hover:bg-teal-600 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 px-2">
            {filteredItems.length === 0 ? (
              <div className="col-span-full text-center py-12 text-gray-500">
                No items found for this category.
              </div>
            ) : (
              filteredItems.map((item: any) => (
                <div
                  key={item.id}
                  className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 transform hover:scale-105 animate-fade-in"
                >
                  {/* Image */}
                  <div className="relative">
                    <img
                      src={item.image || "https://via.placeholder.com/300x200"}
                      alt={item.title}
                      className="w-full h-36 sm:h-40 object-cover"
                      onError={(e) => {
                        e.currentTarget.src = "https://via.placeholder.com/300x200";
                      }}
                    />
                    <div className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
                      {item.badges.map((badge: string) => (
                        <span
                          key={badge}
                          className="bg-white text-gray-800 text-[10px] sm:text-xs font-medium px-1.5 py-0.5 rounded-full shadow"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                    <span className="absolute top-1.5 right-1.5 bg-teal-500 text-white text-xs px-2 py-0.5 rounded">
                      {item.price}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="p-2.5 sm:p-3">
                    <h3 className="text-sm sm:text-base font-semibold mb-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-gray-500 mb-0.5">
                      ⭐ {item.rating} ({item.reviews})
                    </p>
                    <p className="text-xs text-gray-500 mb-0.5">
                      {item.location}
                    </p>
                    <p className="text-xs text-gray-500 mb-2">
                      {item.duration}
                    </p>

                    <button className="w-full bg-teal-500 text-white text-xs py-1.5 rounded hover:bg-teal-600">
                      {item.cta}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
