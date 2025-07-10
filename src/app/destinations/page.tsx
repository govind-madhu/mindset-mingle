'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

interface Location {
  id: string;
  name: string;
  image: string;
  description: string;
  experiences: any[];
  country: string;
  countryId: string;
}

export default function DestinationsPage() {
  const [allLocations, setAllLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCountries = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/countries-with-locations');
        const data = await res.json();
        // Flatten all locations from all countries
        const locations = data.countries.flatMap((country: any) =>
          (country.locations || []).map((location: any) => ({
            ...location,
            country: country.name,
            countryId: country.id
          }))
        );
        setAllLocations(locations);
      } catch (error) {
        setAllLocations([]);
      } finally {
        setLoading(false);
      }
    };
    fetchCountries();
  }, []);

  return (
    <main className="min-h-screen bg-white">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1920&h=1080&fit=crop"
            alt="World Destinations"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/80" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-white leading-tight drop-shadow-lg">
            Discover Amazing Destinations
            <span className="block text-[#327d81] mt-2 drop-shadow-md">Experience Local Culture</span>
          </h1>
          <p className="text-xl md:text-2xl mb-12 text-gray-100 max-w-3xl mx-auto leading-relaxed drop-shadow-md">
            Explore our curated collection of destinations, each offering unique experiences and authentic cultural immersion.
          </p>
          
          {/* Search and CTA Section */}
          <div className="flex flex-col md:flex-row gap-6 justify-center items-center">
            <div className="w-full md:w-auto flex-1 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search destinations..."
                  className="w-full px-6 py-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#327d81]"
                />
                <button className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#327d81] p-3 rounded-full hover:bg-[#3d8d91] transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            </div>
            <Link 
              href="#featured-destinations" 
              className="bg-[#327d81] text-white px-8 py-4 text-lg font-semibold rounded-lg hover:bg-[#3d8d91] transition-colors"
            >
              View Destinations
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 text-center my-8 shadow-lg">
        <h2 className="text-xl font-semibold text-[#13294b]">
          {allLocations.length} Destinations • {allLocations.reduce((acc, loc) => acc + loc.experiences.length, 0)} Experiences • 24/7 Local Support
        </h2>
      </div>

      {/* Featured Destinations */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Popular Destinations
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Explore our most popular destinations and discover unique experiences in each location.
            </p>
          </div>

          {loading ? (
            <div className="text-center text-gray-500 py-10">Loading destinations...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {allLocations.map((location) => (
                <div key={location.id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                  <div className="relative h-64">
                    <Image
                      src={location.image}
                      alt={location.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-2xl font-semibold">{location.name}</h3>
                      <span className="text-[#327d81] font-medium">{location.country}</span>
                    </div>
                    <p className="text-gray-600 mb-4">{location.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">{location.experiences.length} experiences</span>
                      <Link
                        href={`/country/${location.countryId}#${location.id}`}
                        className="inline-flex items-center text-[#327d81] font-medium hover:text-[#3d8d91] transition-colors"
                      >
                        Explore
                        <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-white">
        <div className="container mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Start Your Journey?</h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto">
            Choose your destination and let us help you create unforgettable memories.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="#featured-destinations"
              className="bg-white text-[#327d81] px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors border border-[#327d81]"
            >
              Browse Destinations
            </Link>
            <Link
              href="/experiences"
              className="bg-[#327d81] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#3d8d91] transition-colors"
            >
              View Experiences
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}