import React, { useState } from "react";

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

const events = [
  {
    id: 1,
    image: "https://via.placeholder.com/400x250",
    badges: ["New", "Culture"],
    title: "Authentic Sushi Making Class",
    rating: 4.9,
    reviews: 124,
    price: "$120",
    location: "Tokyo, Japan",
    duration: "3 hours",
    cta: "Book Experience",
  },
  {
    id: 2,
    image: "https://via.placeholder.com/400x250",
    badges: ["Free", "Culture"],
    title: "Street Art Walking Tour",
    rating: 4.8,
    reviews: 186,
    price: "Free",
    location: "Brooklyn, New York",
    duration: "2 hours",
    cta: "Join Event",
  },
  // ... more events
];

export default function HomeExplorePage() {
  const [activeTab, setActiveTab] = useState("All");

  const filteredEvents =
    activeTab === "All"
      ? events
      : events.filter((e) => e.badges.includes(activeTab));

  return (
    <div className="bg-white px-3 py-4 sm:px-4 sm:py-6">
      {/* Title */}
      <h2 className="text-lg sm:text-xl font-semibold text-center my-3 sm:my-5">
        Explore Unique Experiences
      </h2>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 mb-4 sm:mb-5 max-w-3xl mx-auto">
        <input
          placeholder="Search experiences..."
          className="flex-1 border border-gray-300 rounded-md px-2.5 py-1.5 text-sm focus:ring focus:ring-teal-400"
        />
        <input
          placeholder="Where to?"
          className="flex-1 border border-gray-300 rounded-md px-2.5 py-1.5 text-sm focus:ring focus:ring-teal-400"
        />
        <button className="bg-teal-500 text-white px-3 py-1.5 rounded-md text-sm hover:bg-teal-600">
          Filters
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-2.5 py-1 rounded-full text-xs sm:text-sm ${
              activeTab === tab
                ? "bg-teal-500 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Sort Dropdown */}
      <div className="flex justify-end mb-2 sm:mb-3 max-w-5xl mx-auto">
        <select className="border border-gray-300 rounded px-2 py-1 text-xs sm:text-sm">
          <option>Relevance</option>
          <option>Price: Low to High</option>
          <option>Price: High to Low</option>
          <option>Top Rated</option>
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 max-w-5xl mx-auto">
        {filteredEvents.map((event) => (
          <div
            key={event.id}
            className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition"
          >
            {/* Image */}
            <div className="relative">
              <img
                src={event.image}
                alt={event.title}
                className="w-full h-36 sm:h-40 object-cover"
              />
              <div className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
                {event.badges.map((badge) => (
                  <span
                    key={badge}
                    className="bg-white text-gray-800 text-[10px] sm:text-xs font-medium px-1.5 py-0.5 rounded-full shadow"
                  >
                    {badge}
                  </span>
                ))}
              </div>
              <span className="absolute top-1.5 right-1.5 bg-teal-500 text-white text-xs px-2 py-0.5 rounded">
                {event.price}
              </span>
            </div>

            {/* Details */}
            <div className="p-2.5 sm:p-3">
              <h3 className="text-sm sm:text-base font-semibold mb-1">
                {event.title}
              </h3>
              <p className="text-xs text-gray-500 mb-0.5">
                ⭐ {event.rating} ({event.reviews})
              </p>
              <p className="text-xs text-gray-500 mb-0.5">
                {event.location}
              </p>
              <p className="text-xs text-gray-500 mb-2">
                {event.duration}
              </p>

              <button className="w-full bg-teal-500 text-white text-xs py-1.5 rounded hover:bg-teal-600">
                {event.cta}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
