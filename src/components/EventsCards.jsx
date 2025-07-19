import React, { useState } from "react";
import Link from "next/link";

const tabs = [
  "All", "For you", "Online", "Today", "This weekend",
  "Free", "Music", "Food & Drink", "Charity & Causes"
];

const events = [
  {
    id: 1,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "Meditation and Mindset Workshop - Perth - 12 and 13 Jul",
    datetime: "Tomorrow at 9:00 AM",
    location: "Rendezvous Hotel Perth Scarborough",
    price: "From $20.00",
    host: "Antonella Traino",
    followers: "1.2k followers",
    category: "All",
  },
  {
    id: 2,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "PERTH EMO PROM TOUR 2025",
    datetime: "Sat, 19 July, 8:00 PM",
    location: "Badlands Bar",
    price: "From $11.29",
    host: "Emo Night",
    followers: "4.2k followers",
    category: "Music",
  },
  {
    id: 3,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "Krishna Cultural Festival 2025",
    datetime: "Sun, 27 July, 2:30 PM",
    location: "Indian Community Centre (ICC)",
    price: "From $14.89",
    host: "Govinda's - Food for Life Restaurant",
    followers: "241 followers",
    category: "Charity & Causes",
  },
  {
    id: 4,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "IMPULSE PRES. LOSTBOYJAY (CAN)",
    datetime: "Today at 10:00 PM",
    location: "Bar1 Nightclub",
    price: "From $12.32",
    host: "IMPULSE",
    followers: "24 followers",
    category: "Today",
  },
  {
    id: 5,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "Balinese Cooking Class - Traditional Recipes",
    datetime: "Fri, 25 July, 2:00 PM",
    location: "Bali Cooking School",
    price: "From $35.00",
    host: "Chef Wayan",
    followers: "856 followers",
    category: "Food & Drink",
  },
  {
    id: 6,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Free",
    title: "Sunset Beach Yoga Session",
    datetime: "Today at 6:00 PM",
    location: "Cottesloe Beach",
    price: "Free",
    host: "Yoga by the Sea",
    followers: "2.1k followers",
    category: "Free",
  },
  {
    id: 7,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Limited spots",
    title: "Tech Startup Networking Mixer",
    datetime: "Thu, 24 July, 7:00 PM",
    location: "WeWork Perth",
    price: "From $15.00",
    host: "Perth Tech Hub",
    followers: "3.5k followers",
    category: "For you",
  },
  {
    id: 8,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "Live Jazz Night - Smooth Melodies",
    datetime: "Sat, 26 July, 8:30 PM",
    location: "The Jazz Club",
    price: "From $25.00",
    host: "Jazz Collective",
    followers: "1.8k followers",
    category: "Music",
  },
  {
    id: 9,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Free",
    title: "Community Garden Volunteer Day",
    datetime: "Sun, 28 July, 9:00 AM",
    location: "Perth Community Garden",
    price: "Free",
    host: "Green Perth",
    followers: "567 followers",
    category: "Charity & Causes",
  },
  {
    id: 10,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Limited spots",
    title: "Digital Marketing Workshop",
    datetime: "Wed, 23 July, 10:00 AM",
    location: "Perth Business Center",
    price: "From $45.00",
    host: "Marketing Masters",
    followers: "1.9k followers",
    category: "Online",
  },
  {
    id: 11,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "Wine Tasting Evening - Premium Selection",
    datetime: "Fri, 25 July, 7:00 PM",
    location: "Vintage Cellars",
    price: "From $30.00",
    host: "Wine Connoisseurs",
    followers: "2.3k followers",
    category: "Food & Drink",
  },
  {
    id: 12,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Free",
    title: "Weekend Hiking Adventure",
    datetime: "Sat, 26 July, 7:00 AM",
    location: "Kings Park",
    price: "Free",
    host: "Perth Hikers",
    followers: "4.7k followers",
    category: "This weekend",
  },
  {
    id: 13,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Limited spots",
    title: "Photography Masterclass",
    datetime: "Sun, 27 July, 1:00 PM",
    location: "Perth Art Gallery",
    price: "From $40.00",
    host: "Photo Pro",
    followers: "1.4k followers",
    category: "This weekend",
  },
  {
    id: 14,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Nearly full",
    title: "Board Game Night - Strategy Games",
    datetime: "Thu, 24 July, 6:30 PM",
    location: "Game Haven",
    price: "From $8.00",
    host: "Board Game Club",
    followers: "892 followers",
    category: "For you",
  },
  {
    id: 15,
    image: "https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg",
    tag: "Free",
    title: "Online Meditation Session",
    datetime: "Today at 8:00 PM",
    location: "Zoom Meeting",
    price: "Free",
    host: "Mindful Moments",
    followers: "3.2k followers",
    category: "Online",
  },
];

export default function EventsGrid() {
  const [activeTab, setActiveTab] = useState("All");
  const [scrollPosition, setScrollPosition] = useState(0);
  const scrollContainerRef = React.useRef(null);
  const filteredEvents = activeTab === "All"
    ? events
    : events.filter((e) => e.category === activeTab);

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -240, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 240, behavior: 'smooth' });
    }
  };

  return (
    <div className="px-3 sm:px-4 md:px-5 py-4 bg-white">
      {/* Tabs */}
      <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium transition-colors duration-300 whitespace-nowrap
              ${activeTab === tab
                ? "bg-black text-white shadow-md"
                : "bg-gray-200 text-gray-800 hover:bg-gray-300"
              }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Title */}
      <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">Events $30 and under</h3>

      {/* Single Line with Navigation */}
      <div className="relative">
        {/* Left Navigation Button */}
        <button
          onClick={scrollLeft}
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10"
          aria-label="Previous"
          style={{ marginLeft: '0px' }}
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div 
          ref={scrollContainerRef}
          className="flex gap-3 sm:gap-4 pb-2 mx-6 sm:mx-8 overflow-x-auto scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {filteredEvents.map((event) => (
            <Link key={event.id} href={`/event/${event.id}`} passHref legacyBehavior>
              <a className="block flex-shrink-0">
                <div
                  className="bg-white rounded-lg shadow hover:shadow-lg transition-transform transform hover:-translate-y-1 cursor-pointer w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px] h-64 sm:h-72 flex flex-col"
                >
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-32 object-cover rounded-t-lg"
                  />
                  <div className="p-2 sm:p-3 flex-1 flex flex-col">
                    <span className="inline-block bg-red-50 text-red-600 text-xs font-semibold px-1.5 sm:px-2 py-1 rounded-full mb-1.5 sm:mb-2">
                      {event.tag}
                    </span>
                    <h3 className="font-semibold text-sm sm:text-base text-gray-900 leading-tight mb-1 line-clamp-2">
                      {event.title}
                    </h3>
                    <p className="text-xs text-gray-600 mb-0.5 truncate">{event.datetime}</p>
                    <p className="text-xs text-gray-600 mb-0.5 truncate">{event.location}</p>
                    <p className="text-xs text-gray-800 font-medium mb-0.5 truncate">{event.price}</p>
                    <p className="text-[10px] sm:text-[11px] text-gray-500 truncate mt-auto">{event.host} • {event.followers}</p>
                  </div>
                </div>
              </a>
            </Link>
          ))}
        </div>

        {/* Right Navigation Button */}
        <button
          onClick={scrollRight}
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10"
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
