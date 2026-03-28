'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { CURRENCY_SYMBOL } from "@/lib/constants";

// Define the Location type (matches your API response)
interface Location {
  name: string;
  description: string;
  image: string;
  highlights: {
    title: string;
    icon: string;
    description: string;
  }[];
  experiences: {
    id: string;
    title: string;
    description: string;
    image: string;
    duration: string;
    price: string;
    rating: number;
    reviews: number;
  }[];
  upcomingEvents: {
    id: string;
    title: string;
    date: string;
    description: string;
    image: string;
  }[];
}

export default function LocationPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : '';

  const [location, setLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;

    const fetchLocation = async () => {
      try {
        const res = await fetch(`/api/locations/${id}`);
        if (!res.ok) {
          throw new Error(`Location not found (${res.status})`);
        }
        const data = await res.json();
        setLocation(data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch location');
      } finally {
        setLoading(false);
      }
    };

    fetchLocation();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">Loading...</p>
      </div>
    );
  }

  if (error || !location) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Location Not Found</h1>
          <p className="text-gray-600 mb-8">
            {error || "The location you're looking for doesn't exist."}
          </p>
          <Link href="/" className="text-[#327d81] hover:text-[#2a6a6d]">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Navigation />

      {/* Hero Section */}
      <div className="relative h-[60vh] w-full">
        <Image
          src={location.image}
          alt={location.name}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
          <div className="text-center text-white">
            <h1 className="text-5xl font-bold mb-4">{location.name}</h1>
            <p className="text-xl max-w-2xl mx-auto">{location.description}</p>
          </div>
        </div>
      </div>

      {/* Highlights Section */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Highlights</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {location.highlights.map((highlight, index) => (
            <div
              key={index}
              className="bg-gray-50 p-6 rounded-lg text-center hover:shadow-md transition-shadow duration-300"
            >
              <div className="text-4xl mb-3">{highlight.icon}</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {highlight.title}
              </h3>
              <p className="text-gray-600 text-sm">{highlight.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Experiences Section */}
      <div className="bg-gray-50 py-12">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Experiences</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {location.experiences.map((experience) => (
              <div
                key={experience.id}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
              >
                <div className="relative h-48">
                  <Image
                    src={experience.image}
                    alt={experience.title}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                    <h3 className="text-xl font-bold mb-1">{experience.title}</h3>
                    <div className="flex items-center text-sm">
                      <span className="mr-2">⭐ {experience.rating.toFixed(1)}</span>
                      <span>({experience.reviews} reviews)</span>
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {experience.description}
                  </p>
                  <div className="flex justify-between items-center">
                    <div className="text-[#327d81] font-semibold">{experience.price}</div>
                    <Link
                      href={`/experience/${experience.id}`}
                      className="text-[#327d81] hover:text-[#2a6a6d] font-medium"
                    >
                      Learn More →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Events Section */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">Upcoming Events</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {location.upcomingEvents.map((event) => (
            <div
              key={event.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
            >
              <div className="relative h-48">
                <Image
                  src={event.image}
                  alt={event.title}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <h3 className="text-xl font-bold mb-1">{event.title}</h3>
                  <p className="text-sm">{event.date}</p>
                </div>
              </div>
              <div className="p-4">
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{event.description}</p>
                <div className="flex justify-between items-center">
                  <div className="text-[#327d81] font-semibold">{CURRENCY_SYMBOL}25</div>
                  <Link
                    href={`/events/${event.id}`}
                    className="text-[#327d81] hover:text-[#2a6a6d] font-medium"
                  >
                    Register Now →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}
