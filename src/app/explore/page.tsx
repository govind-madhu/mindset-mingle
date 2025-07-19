"use client"
import Navigation from "@/components/Navigation";
import React, { useState } from "react";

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

const events = [
  {
    id: 1,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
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
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Free", "Culture"],
    title: "Street Art Walking Tour",
    rating: 4.8,
    reviews: 186,
    price: "Free",
    location: "Brooklyn, New York",
    duration: "2 hours",
    cta: "Join Event",
  },
  {
    id: 3,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Adventure", "Wellness"],
    title: "Mountain Yoga Retreat",
    rating: 4.7,
    reviews: 89,
    price: "$85",
    location: "Swiss Alps, Switzerland",
    duration: "2 days",
    cta: "Book Experience",
  },
  {
    id: 4,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Culinary", "Cultural"],
    title: "Moroccan Cooking Workshop",
    rating: 4.9,
    reviews: 156,
    price: "$95",
    location: "Marrakech, Morocco",
    duration: "4 hours",
    cta: "Book Experience",
  },
  {
    id: 5,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Art", "Cultural"],
    title: "Florence Art Studio",
    rating: 4.6,
    reviews: 203,
    price: "$75",
    location: "Florence, Italy",
    duration: "3 hours",
    cta: "Book Experience",
  },
  {
    id: 6,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Adventure", "Events"],
    title: "Desert Safari Experience",
    rating: 4.8,
    reviews: 167,
    price: "$140",
    location: "Dubai, UAE",
    duration: "6 hours",
    cta: "Book Experience",
  },
  {
    id: 7,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Wellness", "Cultural"],
    title: "Thai Massage Workshop",
    rating: 4.7,
    reviews: 134,
    price: "$65",
    location: "Bangkok, Thailand",
    duration: "2.5 hours",
    cta: "Book Experience",
  },
  {
    id: 8,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Culinary", "Events"],
    title: "Wine Tasting Tour",
    rating: 4.9,
    reviews: 98,
    price: "$110",
    location: "Bordeaux, France",
    duration: "4 hours",
    cta: "Book Experience",
  },
  {
    id: 9,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Adventure", "Cultural"],
    title: "Machu Picchu Trek",
    rating: 4.8,
    reviews: 245,
    price: "$200",
    location: "Cusco, Peru",
    duration: "2 days",
    cta: "Book Experience",
  },
  {
    id: 10,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Art", "Wellness"],
    title: "Pottery Making Class",
    rating: 4.6,
    reviews: 112,
    price: "$55",
    location: "Kyoto, Japan",
    duration: "2 hours",
    cta: "Book Experience",
  },
  {
    id: 11,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Cultural", "Events"],
    title: "Traditional Dance Workshop",
    rating: 4.7,
    reviews: 178,
    price: "$45",
    location: "Bali, Indonesia",
    duration: "3 hours",
    cta: "Book Experience",
  },
  {
    id: 12,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Adventure", "Wellness"],
    title: "Rock Climbing Adventure",
    rating: 4.8,
    reviews: 156,
    price: "$90",
    location: "Yosemite, USA",
    duration: "5 hours",
    cta: "Book Experience",
  },
  {
    id: 13,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Culinary", "Cultural"],
    title: "Indian Spice Workshop",
    rating: 4.9,
    reviews: 189,
    price: "$70",
    location: "Mumbai, India",
    duration: "3.5 hours",
    cta: "Book Experience",
  },
  {
    id: 14,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Art", "Cultural"],
    title: "Calligraphy Masterclass",
    rating: 4.7,
    reviews: 145,
    price: "$60",
    location: "Seoul, South Korea",
    duration: "2.5 hours",
    cta: "Book Experience",
  },
  {
    id: 15,
    image: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fwww.candorblog.com%2Fwp-content%2Fuploads%2F2017%2F05%2Ftravel-022.jpg&f=1&nofb=1&ipt=f482f76b8d2975048b3489dd0b9ce23db8fc428c379fd2b3280fdeefc222484e",
    badges: ["Wellness", "Events"],
    title: "Meditation Retreat",
    rating: 4.8,
    reviews: 223,
    price: "$120",
    location: "Rishikesh, India",
    duration: "1 day",
    cta: "Book Experience",
  },
];

export default function HomeExplorePage() {
  const [activeTab, setActiveTab] = useState("All");

  const filteredEvents =
    activeTab === "All"
      ? events
      : events.filter((e) => e.badges.includes(activeTab));

  return (
    <div style={{ height: "100vh" }}>
      <style dangerouslySetInnerHTML={{ __html: animations }} />
      <div><Navigation />
      </div>
      <div className="px-2 py-10 sm:px-3 sm:px-3 sm:py-6 max-w-7xl mx-auto" style={{ paddingTop: "5%" }}>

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


        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 px-2">
          {filteredEvents.map((event) => (
            <div
              key={event.id}
              className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 transform hover:scale-105 animate-fade-in"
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
    </div>
  );
}
