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
];

export default function EventsGrid() {
  const [activeTab, setActiveTab] = useState("All");
  const [startIdx, setStartIdx] = useState(0);
  const filteredEvents = activeTab === "All"
    ? events
    : events.filter((e) => e.category === activeTab);

  return (
    <div className="px-2 py-4 bg-white">
      {/* Tabs */}
      <div className="flex space-x-2 overflow-x-auto mb-4 scrollbar-hide">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors duration-300 whitespace-nowrap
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
      <h3 className="text-xl font-bold text-gray-800 mb-4">Events $30 and under</h3>

      {/* Grid */}
      <div className="relative">
        {/* Left Navigation Button */}
        <button
          onClick={() => setStartIdx((prev) => Math.max(prev - 4, 0))}
          disabled={startIdx === 0}
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 disabled:opacity-50 z-10"
          aria-label="Previous"
          style={{ marginLeft: '-24px' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex gap-4 pb-2 mx-8 scrollbar-hide">
          {filteredEvents.slice(startIdx, startIdx + 4).map((event) => (
            <Link key={event.id} href={`/event/${event.id}`} passHref legacyBehavior>
              <a className="block">
                <div
                  className="bg-white rounded-lg shadow hover:shadow-lg transition-transform transform hover:-translate-y-1 cursor-pointer min-w-[220px] max-w-[240px] h-72 flex flex-col"
                >
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-32 object-cover rounded-t-lg"
                  />
                  <div className="p-3 flex-1 flex flex-col">
                    <span className="inline-block bg-red-50 text-red-600 text-xs font-semibold px-2 py-1 rounded-full mb-2">
                      {event.tag}
                    </span>
                    <h3 className="font-semibold text-base text-gray-900 leading-tight mb-1 line-clamp-2">
                      {event.title}
                    </h3>
                    <p className="text-xs text-gray-600 mb-0.5 truncate">{event.datetime}</p>
                    <p className="text-xs text-gray-600 mb-0.5 truncate">{event.location}</p>
                    <p className="text-xs text-gray-800 font-medium mb-0.5 truncate">{event.price}</p>
                    <p className="text-[11px] text-gray-500 truncate mt-auto">{event.host} • {event.followers}</p>
                  </div>
                </div>
              </a>
            </Link>
          ))}
        </div>

        {/* Right Navigation Button */}
        <button
          onClick={() => setStartIdx((prev) => Math.min(prev + 4, Math.max(0, filteredEvents.length - 4)))}
          disabled={startIdx + 4 >= filteredEvents.length}
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 disabled:opacity-50 z-10"
          aria-label="Next"
          style={{ marginRight: '-24px' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
