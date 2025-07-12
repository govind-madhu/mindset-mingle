'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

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
  const [experiences, setExperiences] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'experiences', 'events'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [expRes, evtRes] = await Promise.all([
          fetch('/api/experiences/featured'),
          fetch('/api/events/upcoming'),
        ]);

        const [expData, evtData] = await Promise.all([
          expRes.json(),
          evtRes.json(),
        ]);

        setExperiences(expData);
        setEvents(evtData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredExperiences = experiences.filter(exp => {
    const matchesSearch =
      exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exp.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exp.description ?? '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || exp.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredEvents = events.filter(event => {
    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (event.description ?? '').toLowerCase().includes(searchQuery.toLowerCase());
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

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12 text-gray-600">Loading...</div>
        )}

        {/* Results Grid */}
        {!loading && (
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
                      src={experience.imageUrl}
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
                        {typeof experience.location === 'object' && experience.location !== null ? experience.location.name : (experience.location || '-')}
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
                          {experience.rating} ({experience.reviewCount})
                        </span>
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                      {experience.includes}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-[#327d81] font-semibold">
                        ${experience.price}
                      </span>
                      <span className="text-sm text-gray-500">
                        {typeof experience.category === 'object' && experience.category !== null ? experience.category.name : (experience.category || '-')}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}

            {/* Events */}
            {(activeTab === 'all' || activeTab === 'events') &&
              filteredEvents.map((event) => {
                // Calculate spots left if possible
                let spotsLeft = null;
                if (typeof event.maxParticipants === 'number' && Array.isArray(event.bookings)) {
                  spotsLeft = event.maxParticipants - event.bookings.length;
                } else if (typeof event.spotsLeft === 'number') {
                  spotsLeft = event.spotsLeft;
                }
                return (
                  <Link
                    key={event.id}
                    href={`/event/${event.id}`}
                    className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="relative h-48">
                      <Image
                        src={event.imageUrl}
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
                          {typeof event.location === 'object' && event.location !== null ? event.location.name : (event.location || '-')}
                        </p>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-600">
                          {event.dateTime ? new Date(event.dateTime).toLocaleDateString() : ''}
                        </span>
                        {spotsLeft !== null && (
                          <span className="text-sm text-gray-600">
                            {spotsLeft} spots left
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                        {event.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-[#327d81] font-semibold">
                          {event.price === 0 ? 'Free' : `$${event.price}`}
                        </span>
                        <span className="text-sm text-gray-500">
                          {typeof event.category === 'object' && event.category !== null ? event.category.name : (event.category || '-')}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
          </div>
        )}

        {/* No Results */}
        {!loading && filteredExperiences.length === 0 && filteredEvents.length === 0 && (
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
