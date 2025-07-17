import React, { useState } from "react";

const event = {
  id: 2,
  title: "Street Art Walking Tour",
  date: "July 8, 2025",
  time: "10:00 AM - 12:00 PM",
  location: "Brooklyn, New York",
  price: "Free",
  description:
    "Explore the vibrant street art scene in Brooklyn with local artists and historians. Discover hidden murals, learn about the artists behind the works, and understand the cultural significance of street art in urban communities.",
  about:
    "Join us for an immersive journey through Brooklyn’s most dynamic neighborhoods as we explore the ever-evolving world of street art. This guided tour will take you through Bushwick, Williamsburg, and DUMBO, showcasing some of the most impressive murals and graffiti in New York City.",
  schedule: [
    { time: "10:00 AM", activity: "Meet at Bushwick Art Park" },
    { time: "10:15 AM", activity: "Introduction to Street Art History" },
    { time: "10:30 AM", activity: "Bushwick Mural Walk" },
    { time: "11:15 AM", activity: "Artist Meet & Greet" },
    { time: "11:45 AM", activity: "Community Art Project" },
    { time: "12:00 PM", activity: "Tour Conclusion & Q&A" },
  ],
  includes: [
    "Expert local guide",
    "Meet local artists",
    "Photo opportunities",
    "Street art map and booklet",
    "Community art participation",
    "Small group experience",
  ],
  host: {
    name: "Brooklyn Art Collective",
    avatar: "https://via.placeholder.com/50",
    description:
      "A community-driven organization promoting street art and urban culture in Brooklyn.",
  },
};

export default function EventDetailPage() {
  const [participants, setParticipants] = useState(1);

  return (
    <div className="bg-white px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Content */}
        <div className="lg:col-span-2">
          {/* Image */}
          <img
            src="https://via.placeholder.com/800x400"
            alt={event.title}
            className="w-full rounded-lg mb-4"
          />

          {/* Title & Date */}
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">
            {event.title}
          </h1>
          <p className="text-sm text-gray-500 mb-4">
            📅 {event.date} · 🕒 {event.time} · 📍 {event.location}
          </p>

          {/* Description */}
          <p className="text-gray-700 text-sm sm:text-base mb-4">
            {event.description}
          </p>

          <h2 className="text-lg font-medium mb-2">About This Event</h2>
          <p className="text-gray-700 text-sm sm:text-base mb-6">
            {event.about}
          </p>

          {/* Schedule */}
          <h2 className="text-lg font-medium mb-2">Event Schedule</h2>
          <ul className="mb-6">
            {event.schedule.map((item, idx) => (
              <li key={idx} className="flex gap-3 text-sm mb-2">
                <span className="font-medium text-gray-800 w-24">{item.time}</span>
                <span className="text-gray-700">{item.activity}</span>
              </li>
            ))}
          </ul>

          {/* What's Included */}
          <h2 className="text-lg font-medium mb-2">What's Included</h2>
          <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1 mb-6">
            {event.includes.map((include, idx) => (
              <li key={idx}>{include}</li>
            ))}
          </ul>

          {/* Host */}
          <div className="flex items-center gap-3 mt-6">
            <img
              src={event.host.avatar}
              alt={event.host.name}
              className="w-12 h-12 rounded-full"
            />
            <div>
              <p className="font-medium text-gray-800">{event.host.name}</p>
              <p className="text-sm text-gray-500">{event.host.description}</p>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="border rounded-lg p-4 shadow-md sticky top-4">
          <h3 className="text-lg font-medium mb-3 text-teal-600">{event.price}</h3>

          <p className="text-sm mb-2">Per person</p>

          {/* Participants */}
          <div className="mb-4">
            <p className="text-sm font-medium mb-2">Number of Participants</p>
            <input
              type="number"
              min={1}
              value={participants}
              onChange={(e) => setParticipants(parseInt(e.target.value) || 1)}
              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            />
          </div>

          <button className="w-full bg-teal-500 text-white py-2 rounded hover:bg-teal-600 text-sm">
            Join Event
          </button>

          {/* Info */}
          <div className="mt-5">
            <h4 className="text-sm font-medium mb-1">Important Information</h4>
            <ul className="text-xs text-gray-600 list-disc pl-5">
              <li>Meeting Point: Bushwick Art Park</li>
              <li>Duration: 2 hours</li>
              <li>What to Bring: Comfortable clothing, camera (optional)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}