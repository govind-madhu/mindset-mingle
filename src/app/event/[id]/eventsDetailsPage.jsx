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
    <div className="bg-white px-3 sm:px-4 md:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-6 gap-4 sm:gap-6">
        {/* Left Content */}
        <div className="lg:col-span-3">
          {/* Image */}
          <img
            src="https://via.placeholder.com/1200x500"
            alt={event.title}
            className="w-full rounded-lg mb-4 h-64 sm:h-80 md:h-96 object-cover"
          />

          {/* Title & Date */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold mb-3">
            {event.title}
          </h1>
          <p className="text-sm sm:text-base text-gray-500 mb-6">
            📅 {event.date} · 🕒 {event.time} · 📍 {event.location}
          </p>

          {/* Description */}
          <p className="text-gray-700 text-sm sm:text-base lg:text-lg mb-6 leading-relaxed">
            {event.description}
          </p>

          <h2 className="text-lg sm:text-xl font-medium mb-3">About This Event</h2>
          <p className="text-gray-700 text-sm sm:text-base lg:text-lg mb-8 leading-relaxed">
            {event.about}
          </p>

          {/* Schedule */}
          <h2 className="text-lg sm:text-xl font-medium mb-3">Event Schedule</h2>
          <ul className="mb-8 space-y-2">
            {event.schedule.map((item, idx) => (
              <li key={idx} className="flex gap-4 text-sm sm:text-base p-3 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-800 w-24 flex-shrink-0">{item.time}</span>
                <span className="text-gray-700">{item.activity}</span>
              </li>
            ))}
          </ul>

          {/* What's Included */}
          <h2 className="text-lg sm:text-xl font-medium mb-3">What's Included</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-8">
            {event.includes.map((include, idx) => (
              <li key={idx} className="flex items-center text-sm sm:text-base text-gray-700 p-2 bg-green-50 rounded-lg">
                <span className="text-green-600 mr-2">✓</span>
                {include}
              </li>
            ))}
          </ul>

          {/* Host */}
          <div className="flex items-center gap-4 mt-8 p-4 bg-gray-50 rounded-lg">
            <img
              src={event.host.avatar}
              alt={event.host.name}
              className="w-16 h-16 rounded-full"
            />
            <div>
              <p className="font-medium text-gray-800 text-lg">{event.host.name}</p>
              <p className="text-sm sm:text-base text-gray-500">{event.host.description}</p>
            </div>
          </div>
        </div>
        {/* Right Sidebar */}
        <div className="border rounded-lg p-4 sm:p-6 lg:p-8 shadow-md sticky top-4 lg:col-span-3 w-full max-w-lg mx-auto lg:mx-0">
          {/* Header */}
          <h2 className="text-xl font-bold text-gray-800 mb-6">Book This Event</h2>

          {/* Choose Package */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 text-base mb-3">Choose Package</h3>
            <div className="space-y-2">
              <div className="border-2 border-teal-500 bg-teal-50 rounded-lg p-3 cursor-pointer">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-800">Basic Event (2 hours)</span>
                  <span className="font-bold text-teal-600">{event.price}</span>
                </div>
              </div>
              <div className="border-2 border-gray-200 rounded-lg p-3 cursor-pointer hover:border-gray-300">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-800">Premium Experience (3 hours)</span>
                  <span className="font-bold text-gray-600">$220</span>
                </div>
              </div>
            </div>
          </div>

          {/* Select Time */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 text-base mb-3">Select Time</h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="border-2 border-teal-500 bg-teal-50 rounded-lg p-2 text-center cursor-pointer">
                <span className="font-medium text-teal-600">10:00 AM</span>
              </div>
              <div className="border-2 border-gray-200 rounded-lg p-2 text-center cursor-pointer hover:border-gray-300">
                <span className="font-medium text-gray-600">1:00 PM</span>
              </div>
              <div className="border-2 border-gray-200 rounded-lg p-2 text-center cursor-pointer hover:border-gray-300">
                <span className="font-medium text-gray-600">4:00 PM</span>
              </div>
            </div>
          </div>

          {/* Participants */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 text-base mb-3">Participants</h3>
            <input
              type="number"
              min={1}
              value={participants}
              onChange={(e) => setParticipants(parseInt(e.target.value) || 1)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          {/* Total */}
          <div className="mb-6">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-gray-800 text-base">Total</h3>
              <span className="font-bold text-xl text-gray-800">{event.price}</span>
            </div>
          </div>

          {/* Book Now Button */}
          <button className="w-full bg-teal-500 text-white py-3 rounded-lg hover:bg-teal-600 text-base font-semibold transition-colors mb-6">
            Book Now
          </button>

          {/* What's Included */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 text-base mb-3">What's Included</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li className="flex items-start gap-2">
                <span className="text-teal-600 mt-0.5">•</span>
                <span>Expert local guide</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-600 mt-0.5">•</span>
                <span>Meet local artists</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-600 mt-0.5">•</span>
                <span>Photo opportunities</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-600 mt-0.5">•</span>
                <span>Street art map and booklet</span>
              </li>
            </ul>
          </div>

          {/* What's Not Included */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 text-base mb-3">What's Not Included</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li className="flex items-start gap-2">
                <span className="text-red-500 mt-0.5">•</span>
                <span>Transportation</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-500 mt-0.5">•</span>
                <span>Alcoholic drinks</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-500 mt-0.5">•</span>
                <span>Gratuity</span>
              </li>
            </ul>
          </div>

          {/* Cancellation Policy */}
          <div className="pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Free cancellation up to 2 hours before the event
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
