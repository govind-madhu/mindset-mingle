'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

// Define the Location type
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

// This would typically come from a database or API
export const locationData: Record<string, Location> = {
  delhi: {
    name: 'Delhi',
    description:
      'The heart of India, where ancient traditions meet modern life. Experience the perfect blend of historical monuments, vibrant markets, and contemporary culture.',
    image:
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=1200&h=600&fit=crop',
    highlights: [
      {
        title: 'Historical Monuments',
        icon: '🏛️',
        description: 'Explore ancient forts and monuments',
      },
      {
        title: 'Street Food',
        icon: '🍽️',
        description: 'Taste authentic local cuisine',
      },
      {
        title: 'Shopping',
        icon: '🛍️',
        description: 'Discover traditional markets',
      },
      {
        title: 'Cultural Heritage',
        icon: '🎭',
        description: 'Experience rich traditions',
      },
    ],
    experiences: [
      {
        id: 'delhi-food-tour',
        title: 'Old Delhi Food Tour',
        description:
          "Explore the culinary delights of Old Delhi with our expert guide. Taste authentic street food and learn about the city's rich food culture.",
        image:
          'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop',
        duration: '3 hours',
        price: '$25',
        rating: 4.8,
        reviews: 156,
      },
      {
        id: 'delhi-heritage-walk',
        title: 'Heritage Walk',
        description:
          "Discover the historical monuments of Delhi, including Red Fort, Jama Masjid, and Chandni Chowk. Learn about the city's rich history and architecture.",
        image:
          'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop',
        duration: '4 hours',
        price: '$30',
        rating: 4.7,
        reviews: 203,
      },
      {
        id: 'delhi-shopping-tour',
        title: 'Shopping Tour',
        description:
          "Experience Delhi's famous markets, from traditional bazaars to modern shopping malls. Find unique souvenirs and local crafts.",
        image:
          'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800&h=600&fit=crop',
        duration: '5 hours',
        price: '$35',
        rating: 4.6,
        reviews: 178,
      },
    ],
    upcomingEvents: [
      {
        id: 'delhi-food-festival',
        title: 'Delhi Food Festival',
        date: 'July 15, 2024',
        description:
          "A celebration of Delhi's diverse culinary heritage featuring top chefs and street food vendors.",
        image:
          'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop',
      },
      {
        id: 'delhi-cultural-show',
        title: 'Cultural Show',
        date: 'July 20, 2024',
        description:
          "Experience traditional dance, music, and art performances showcasing Delhi's rich cultural heritage.",
        image:
          'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop',
      },
    ],
  },
};

export default function LocationPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const location = locationData[id];

  if (!location) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Location Not Found</h1>
          <p className="text-gray-600 mb-8">The location you're looking for doesn't exist.</p>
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
            <div key={index} className="bg-gray-50 p-6 rounded-lg text-center hover:shadow-md transition-shadow duration-300">
              <div className="text-4xl mb-3">{highlight.icon}</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{highlight.title}</h3>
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
              <div key={experience.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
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
                      <span className="mr-2">⭐ {experience.rating}</span>
                      <span>({experience.reviews} reviews)</span>
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{experience.description}</p>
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
            <div key={event.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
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
                  <div className="text-[#327d81] font-semibold">$25</div>
                  <Link
                    href={`/event/${event.id}`}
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
