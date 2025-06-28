'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

// Sample data for experiences and events
const experiences = [
  {
    id: 'kerala-cooking',
    title: 'Traditional Kerala Cooking Class',
    location: 'Kochi, India',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
    duration: '3 hours',
    price: 45,
    rating: 4.8,
    reviews: 128,
    category: 'Culinary',
    description: 'Learn authentic Kerala cuisine from local chefs in a traditional setting.'
  },
  {
    id: 'bangkok-temple',
    title: 'Bangkok Temple Tour',
    location: 'Bangkok, Thailand',
    image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&h=600&fit=crop',
    duration: '4 hours',
    price: 35,
    rating: 4.7,
    reviews: 95,
    category: 'Cultural',
    description: 'Explore ancient temples and learn about Thai Buddhist culture.'
  },
  {
    id: 'delhi-food',
    title: 'Old Delhi Food Tour',
    location: 'Delhi, India',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop',
    duration: '3 hours',
    price: 30,
    rating: 4.9,
    reviews: 156,
    category: 'Culinary',
    description: 'Taste authentic street food and learn about Delhi\'s culinary heritage.'
  }
];

const events = [
  {
    id: 'travel-meetup',
    title: 'Travel Meetup: Southeast Asia',
    date: '2024-07-15',
    location: 'Virtual',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&h=600&fit=crop',
    price: 0,
    capacity: 50,
    remainingSpots: 35,
    category: 'Networking',
    description: 'Connect with fellow travelers and share experiences from Southeast Asia.'
  },
  {
    id: 'cultural-workshop',
    title: 'Cultural Workshop: Indian Cuisine',
    date: '2024-07-20',
    location: 'Virtual',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
    price: 25,
    capacity: 30,
    remainingSpots: 15,
    category: 'Workshop',
    description: 'Learn about Indian spices and cooking techniques from expert chefs.'
  }
];

const categories = [
  'All',
  'Culinary',
  'Cultural',
  'Adventure',
  'Wellness',
  'Networking',
  'Workshop'
];

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'experiences', 'events'

  const filteredExperiences = experiences.filter(exp => {
    const matchesSearch = exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         exp.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         exp.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || exp.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         event.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         event.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || event.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* Hero Section */}
      <div className="pt-24 pb-12 bg-gradient-to-r from-[#327d81] to-[#2a6a6d]">
        <div className="container mx-auto max-w-6xl px-4">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Explore Experiences & Events
          </h1>
          <p className="text-xl text-white/90 mb-8 max-w-2xl">
            Discover unique experiences and connect with like-minded travelers through our curated events.
          </p>
          
          {/* Search Bar */}
          <div className="relative max-w-2xl">
            <input
              type="text"
              placeholder="Search experiences and events..."
              className="w-full px-6 py-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/30"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg
              className="absolute right-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-white/60"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="container mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap gap-4 items-center justify-between mb-8">
          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-[#327d81] text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Tab Filter */}
          <div className="flex gap-2 bg-white p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'all'
                  ? 'bg-[#327d81] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setActiveTab('experiences')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'experiences'
                  ? 'bg-[#327d81] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Experiences
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'events'
                  ? 'bg-[#327d81] text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Events
            </button>
          </div>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Experiences */}
          {(activeTab === 'all' || activeTab === 'experiences') &&
            filteredExperiences.map((experience) => (
              <Link
                key={experience.id}
                href={`/experience/${experience.id}`}
                className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="relative h-48">
                  <Image
                    src={experience.image}
                    alt={experience.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-xl font-semibold text-white mb-1">
                      {experience.title}
                    </h3>
                    <p className="text-white/90 text-sm">
                      {experience.location}
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">
                      {experience.duration}
                    </span>
                    <div className="flex items-center">
                      <svg
                        className="w-4 h-4 text-yellow-400"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="ml-1 text-sm text-gray-600">
                        {experience.rating} ({experience.reviews})
                      </span>
                    </div>
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                    {experience.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-[#327d81] font-semibold">
                      ${experience.price}
                    </span>
                    <span className="text-sm text-gray-500">
                      {experience.category}
                    </span>
                  </div>
                </div>
              </Link>
            ))}

          {/* Events */}
          {(activeTab === 'all' || activeTab === 'events') &&
            filteredEvents.map((event) => (
              <Link
                key={event.id}
                href={`/event/${event.id}`}
                className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="relative h-48">
                  <Image
                    src={event.image}
                    alt={event.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="text-xl font-semibold text-white mb-1">
                      {event.title}
                    </h3>
                    <p className="text-white/90 text-sm">
                      {event.location}
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">
                      {new Date(event.date).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                    <span className="text-sm text-gray-600">
                      {event.remainingSpots} spots left
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                    {event.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-[#327d81] font-semibold">
                      {event.price === 0 ? 'Free' : `$${event.price}`}
                    </span>
                    <span className="text-sm text-gray-500">
                      {event.category}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
        </div>

        {/* No Results */}
        {filteredExperiences.length === 0 && filteredEvents.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No results found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search or filters to find what you're looking for.
            </p>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
} 