import React, { useState, useEffect } from "react";

const images = [
  "/images/BackgroundImg.jpg",
  "/images/surfer-wave.jpg",
  "/images/BackgroundImg.jpg", // Add as many images as you want
  "/images/surfer-wave.jpg",
];

export default function DiscoverPage() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) =>
        prevIndex === images.length - 1 ? 0 : prevIndex + 1
      );
    }, 5000); // Change image every 5 seconds

    return () => clearInterval(interval); // Clean up
  }, []);

  return (
    <div
      className="flex flex-col items-center justify-center bg-no-repeat bg-cover bg-center relative transition-all duration-1000"
      style={{
        backgroundImage: `url(${images[currentIndex]})`,
        height: '95vh',
      }}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-black bg-opacity-40"></div>

      {/* Content */}
      <div className="relative z-10 text-center">
        <h1 className="text-4xl font-bold text-white">Discover Authentic</h1>
        <h2 className="text-4xl font-bold text-white mt-2">
          Cultural Experiences
        </h2>
        <p className="mt-4 text-gray-200 max-w-xl mx-auto">
          Connect with passionate local hosts and immerse yourself in unique
          cultural experiences that create lasting memories and meaningful
          connections.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative z-10 flex flex-col md:flex-row gap-4 mt-8 w-full max-w-3xl px-4">
        <input
          placeholder="Cooking class, art tour, hiking..."
          className="flex-1 border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <input
          placeholder="City, country, or region"
          className="flex-1 border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <input
          placeholder="dd-mm-yyyy"
          type="date"
          className="flex-1 border border-gray-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {/* Search Button */}
      <button className="relative z-10 mt-6 bg-gradient-to-r from-green-500 to-teal-500 text-white px-8 py-3 rounded-md hover:opacity-90">
        Find Your Perfect Experience
      </button>
    </div>
  );
}
