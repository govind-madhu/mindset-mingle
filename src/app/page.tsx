'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '../components/Navigation';
import ExperienceCards from '../components/ExperienceCards';
import EventsCards from '../components/EventsCards';
import DiscoverPage from '../components/LandingPage';
import HomePage from '../app/home/Home';
// import HomeExplorePage from './explore/explorepage';
import ExperienceDetailPage from './experiences/[id]/experienceDetailsPage';
import EventDetailPage from './event/[id]/eventsDetailsPage';
const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-xl font-bold mb-4">MindsetMingle</h3>
            <p className="text-gray-400">
              Discover authentic travel experiences and create lasting memories with local communities.
            </p>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link href="/experiences" className="text-gray-400 hover:text-white transition-colors">Experiences</Link></li>
              <li><Link href="/events" className="text-gray-400 hover:text-white transition-colors">Events</Link></li>
              <li><Link href="/about" className="text-gray-400 hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="text-gray-400 hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Destinations</h4>
            <ul className="space-y-2">
              <li><Link href="/india" className="text-gray-400 hover:text-white transition-colors">India</Link></li>
              <li><Link href="/thailand" className="text-gray-400 hover:text-white transition-colors">Thailand</Link></li>
              <li><Link href="/japan" className="text-gray-400 hover:text-white transition-colors">Japan</Link></li>
              <li><Link href="/morocco" className="text-gray-400 hover:text-white transition-colors">Morocco</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Connect With Us</h4>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
        
        <div className="border-t border-gray-800 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm">
              © 2024 MindsetMingle. All rights reserved.
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link href="/privacy" className="text-gray-400 hover:text-white text-sm transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms" className="text-gray-400 hover:text-white text-sm transition-colors">
                Terms of Service
              </Link>
              <Link href="/cookies" className="text-gray-400 hover:text-white text-sm transition-colors">
                Cookie Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

const QuickStats = () => (
  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 text-center my-8 shadow-lg">
    <h2 className="text-xl font-semibold text-[#13294b]">2,847 Experiences • 156 Countries • 12,450 Happy Travelers</h2>
  </div>
);

const HeroSection = () => (
  <div className="relative h-screen">
            <Image
      src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=2021"
      alt="Global Travel"
      fill
      className="object-cover"
      priority
    />
    <div className="absolute inset-0 bg-black/50" />
    <div className="absolute inset-0 flex items-center">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
            Discover Authentic Travel Experiences
          </h1>
          <p className="text-xl text-white/90 mb-8">
            Connect with local communities and create unforgettable memories around the world
          </p>
          <div className="flex flex-wrap gap-4">
            <Link 
              href="/destinations"
              className="bg-[#327d81] text-white px-8 py-4 rounded-full font-medium hover:bg-[#2a6a6d] transition-colors"
            >
              Explore Destinations
            </Link>
            <Link 
              href="/experiences"
              className="bg-white text-[#327d81] px-8 py-4 rounded-full font-medium hover:bg-gray-100 transition-colors"
            >
              Browse Experiences
            </Link>
          </div>
        </div>
      </div>
    </div>
  </div>
);
function ChooseCountry() {
  const [countries, setCountries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchCountries() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/countries');
        if (!res.ok) throw new Error('Failed to fetch countries');
        const data = await res.json();
        setCountries(data);
      } catch (e: any) {
        setError(e.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    }
    fetchCountries();
  }, []);

  return (
    <section className="py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Country</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Select a destination to explore unique cultural experiences and local communities
          </p>
        </div>
        {loading ? (
          <div className="text-center py-12 text-gray-600">Loading...</div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {countries.map((country) => (
              <Link
                key={country.id}
                href={`/country/${country.id}`}
                className="group relative overflow-hidden rounded-2xl shadow-lg aspect-[4/3]"
              >
                <Image
                  src={country.imageUrl || '/uploads/globe.svg'}
                  alt={country.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                <div className="absolute inset-0 p-8 flex flex-col justify-end">
                  <h3 className="text-3xl font-bold text-white mb-2">{country.name}</h3>
                  <p className="text-white/90 mb-4 line-clamp-2">{country.description}</p>
                  <div className="flex items-center text-white group-hover:translate-x-2 transition-transform">
                    <span className="font-medium">Explore {country.name}</span>
                    <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function FeaturedExperiences() {
  const [experiences, setExperiences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchExperiences() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/experiences/featured');
        if (!res.ok) throw new Error('Failed to fetch experiences');
        const data = await res.json();
        setExperiences(data);
      } catch (e: any) {
        setError(e.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    }
    fetchExperiences();
  }, []);

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-4">Featured Experiences</h2>
        <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
          Discover unique cultural experiences curated by local experts
        </p>
        {loading ? (
          <div className="text-center py-12 text-gray-600">Loading...</div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">{error}</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {experiences.map((experience, index) => (
              <div key={experience.id || index} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative h-48">
                  <Image
                    src={
                      experience.imageUrl
                        || (experience.media && experience.media[0]?.url)
                        || '/uploads/bali-cooking.jpg'
                    }
                    alt={experience.title}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                        {experience.locationName || experience.location || '-'}
                      </span>
                      <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                        {experience.duration}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{experience.title}</h3>
                  <p className="text-gray-600 mb-4 line-clamp-2">{experience.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold text-[#327d81]">${experience.price}</span>
                    <Link href={`/experience/${experience.id}`} className="text-[#327d81] hover:text-[#2a6a6d] font-medium">
                      Learn More →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}



function UpcomingEvents() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchEvents() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/events/upcoming');
        if (!res.ok) throw new Error('Failed to fetch events');
        const data = await res.json();
        setEvents(data);
      } catch (e: any) {
        setError(e.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, []);

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-4">Upcoming Events</h2>
        <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
          Join our community events and connect with fellow travelers and local experts.
        </p>
        {loading ? (
          <div className="text-center py-12 text-gray-600">Loading...</div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">{error}</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {events.map((event) => (
              <Link href={`/event/${event.id}`} key={event.id} className="block">
                <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative h-48">
                    <Image
                      src={event.imageUrl || '/uploads/bali-cooking.jpg'}
                      alt={event.title}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                          {event.dateTime ? new Date(event.dateTime).toLocaleDateString() : ''}
                        </span>
                        <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                          {typeof event.location === 'object' && event.location !== null ? event.location.name : (event.location || '-')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.title}</h3>
                    <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold text-[#327d81]">{event.price === 0 ? 'Free' : `$${event.price}`}</span>
                      <span className="text-[#327d81] hover:text-[#2a6a6d] font-medium">
                        View Details →
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const BecomeHost = () => {
  return (
    <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">Become a Host</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Share your culture, expertise, and passion with travelers from around the world
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-[#327d81]/10 rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-[#327d81]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Create Experiences</h3>
            <p className="text-gray-600">
              Design unique experiences that showcase your local culture, traditions, and expertise
            </p>
          </div>

          <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-[#327d81]/10 rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-[#327d81]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Earn Income</h3>
            <p className="text-gray-600">
              Turn your passion into profit while sharing authentic experiences with travelers
            </p>
          </div>

          <div className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-[#327d81]/10 rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8 text-[#327d81]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Global Reach</h3>
            <p className="text-gray-600">
              Connect with travelers worldwide and build your own community of experience seekers
            </p>
          </div>
        </div>

        <div className="text-center mt-12">
          <Link
            href="/partner"
            className="inline-block bg-[#327d81] text-white px-8 py-4 rounded-full font-medium hover:bg-[#2a6a6d] transition-colors"
          >
            Start Hosting Today
          </Link>
        </div>
      </div>
    </section>
  );
};

export default function Home() {
  return (
<main className="min-h-screen" style={{ backgroundColor: 'white' }}>
  <Navigation />
    <HomePage />
    {/* <HomeExplorePage/> */}
    {/* <ExperienceDetailPage/> */}
    {/* <EventDetailPage/> */}
    {/* <DiscoverPage /> */}
    {/* <HeroSection /> */}
    {/* <EventsCards /> */}
    {/* <QuickStats /> */}
    {/* <ExperienceCards /> */}
    {/* <ChooseCountry /> */}
    {/* <FeaturedExperiences /> */}
    {/* <UpcomingEvents /> */}
    {/* <BecomeHost /> */}
    <Footer />
</main>

  );
}