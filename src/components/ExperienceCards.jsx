'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart } from 'lucide-react';

// Simple hover effects CSS
const animations = `
  .card-hover {
    transition: all 0.3s ease;
  }
  
  .card-hover:hover {
    transform: translateY(-4px);
    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
  }
  
  .button-hover {
    transition: all 0.2s ease;
  }
  
  .button-hover:hover {
    transform: scale(1.05);
  }
`;

const dummyExperiences = [
  {
    id: 'exp1',
    title: 'Bali Cooking Class',
    description: 'Learn to cook authentic Balinese cuisine with a local chef.',
    locationName: 'Ubud, Bali',
    price: 120,
    duration: '3 hours',
    isFeatured: true,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp2',
    title: 'Paris Photography Walk',
    description: 'Capture the beauty of Paris on this guided photography tour.',
    locationName: 'Paris, France',
    price: 80,
    duration: '2 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp3',
    title: 'Tokyo Sushi Making Experience',
    description: 'Master sushi making with a professional Tokyo chef.',
    locationName: 'Shinjuku, Tokyo',
    price: 150,
    duration: '2.5 hours',
    isFeatured: true,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp4',
    title: 'Safari Adventure in Kenya',
    description: 'Explore the wild savannahs of Kenya on a guided safari tour.',
    locationName: 'Maasai Mara, Kenya',
    price: 500,
    duration: '5 days',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp5',
    title: 'Moroccan Desert Trek',
    description: 'Experience the magic of the Sahara Desert with camel rides and camping.',
    locationName: 'Marrakech, Morocco',
    price: 200,
    duration: '2 days',
    isFeatured: true,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp6',
    title: 'Thai Massage Workshop',
    description: 'Learn traditional Thai massage techniques from certified instructors.',
    locationName: 'Bangkok, Thailand',
    price: 95,
    duration: '4 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp7',
    title: 'Indian Yoga Retreat',
    description: 'Deepen your yoga practice in the spiritual heart of India.',
    locationName: 'Rishikesh, India',
    price: 180,
    duration: '3 days',
    isFeatured: true,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp8',
    title: 'Japanese Tea Ceremony',
    description: 'Experience the traditional Japanese tea ceremony in Kyoto.',
    locationName: 'Kyoto, Japan',
    price: 65,
    duration: '1.5 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp9',
    title: 'Vietnamese Street Food Tour',
    description: 'Explore Hanoi\'s vibrant street food scene with a local guide.',
    locationName: 'Hanoi, Vietnam',
    price: 45,
    duration: '3 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp10',
    title: 'Turkish Hammam Experience',
    description: 'Relax in a traditional Turkish bath and spa treatment.',
    locationName: 'Istanbul, Turkey',
    price: 75,
    duration: '2 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp11',
    title: 'Peruvian Cooking Class',
    description: 'Learn to cook authentic Peruvian dishes with local ingredients.',
    locationName: 'Lima, Peru',
    price: 110,
    duration: '3.5 hours',
    isFeatured: true,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp12',
    title: 'Greek Island Sailing',
    description: 'Sail around the beautiful Greek islands on a private yacht.',
    locationName: 'Santorini, Greece',
    price: 350,
    duration: '1 day',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp13',
    title: 'Brazilian Capoeira Class',
    description: 'Learn the art of Capoeira, a Brazilian martial art and dance.',
    locationName: 'Rio de Janeiro, Brazil',
    price: 60,
    duration: '2 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp14',
    title: 'Egyptian Pyramids Tour',
    description: 'Explore the ancient pyramids and learn about Egyptian history.',
    locationName: 'Cairo, Egypt',
    price: 85,
    duration: '4 hours',
    isFeatured: false,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
  {
    id: 'exp15',
    title: 'Australian Aboriginal Art Workshop',
    description: 'Create traditional Aboriginal art with indigenous artists.',
    locationName: 'Uluru, Australia',
    price: 130,
    duration: '3 hours',
    isFeatured: true,
    media: [{ url: 'https://media.istockphoto.com/id/1473868732/photo/girl-friends-sitting-on-a-clifftop-viewpoint-and-admiring-view-of-majestic-flying-hot-air.jpg?s=612x612&w=0&k=20&c=2lPLwKH8se_8CEICqUHzwAm_LhXc7ypj7qfEGUyGlZc=' }],
  },
];

export default function ExperienceCards({ experiences = dummyExperiences }) {
  const [scrollPosition, setScrollPosition] = useState(0);
  const scrollContainerRef = React.useRef(null);
  const [favorites, setFavorites] = useState(
    experiences.reduce((acc, exp) => {
      acc[exp.id] = exp.isFavorite || false;
      return acc;
    }, {})
  );
  const [activeCountry, setActiveCountry] = useState('All Countries');


  const countries = [
    'All Countries',
    ...new Set(experiences.map((exp) => exp.locationName.split(',').pop().trim())),
  ];

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -240, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 240, behavior: 'smooth' });
    }
  };

  const toggleFavorite = (id) => {
    setFavorites((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const sortedExperiences = [...experiences].sort((a, b) => {
    if (a.isFeatured && !b.isFeatured) return -1;
    if (!a.isFeatured && b.isFeatured) return 1;
    return a.price - b.price;
  });

  const filteredExperiences =
    activeCountry === 'All Countries'
      ? sortedExperiences
      : sortedExperiences.filter((exp) =>
          exp.locationName.includes(activeCountry)
        );

  // Determine heading text
  const headingText = activeCountry === 'All Countries'
    ? 'All Experiences'
    : `Experiences in ${activeCountry}`;

  return (
    <div className="relative w-full bg-white px-3 sm:px-4 md:px-6 py-1 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: animations }} />
      
      <div className="flex space-x-1 sm:space-x-2 overflow-x-auto mb-4 scrollbar-hide">
        {countries.map((country) => (
          <button
            key={country}
            onClick={() => {
              setActiveCountry(country);
            }}
            className={`px-2 sm:px-3 py-1 rounded-full text-xs whitespace-nowrap button-hover ${
              activeCountry === country
                ? 'bg-black text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {country}
          </button>
        ))}
      </div>

      {/* Heading for selected country */}
      <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
        {headingText}
      </h3>

      {/* Single Line with Navigation */}
      <div className="relative">
        {/* Left Navigation Button */}
        <button
          onClick={scrollLeft}
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10 button-hover"
          aria-label="Previous"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div 
          ref={scrollContainerRef}
          className="flex gap-3 sm:gap-4 pb-2 mx-6 sm:mx-8 overflow-x-auto scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {filteredExperiences.map((exp) => (
            <Link key={exp.id} href={`/experiences/1`} passHref legacyBehavior>
              <a className="flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden card-hover relative block w-[180px] sm:w-[200px] md:w-[220px] lg:w-[240px]">
                <div className="relative h-32">
                  <Image
                    src={exp.media && exp.media[0]?.url}
                    alt={exp.title}
                    fill
                    className="object-cover"
                  />
                  {exp.isFeatured && (
                    <span className="absolute top-2 left-2 bg-yellow-400 text-black text-xs font-semibold px-2 py-0.5 rounded">
                      Popular
                    </span>
                  )}
                  <button
                    onClick={e => { e.preventDefault(); toggleFavorite(exp.id); }}
                    className="absolute top-2 right-2 bg-white/80 rounded-full p-1 hover:bg-white shadow button-hover"
                    aria-label="Favorite"
                  >
                    <Heart
                      size={18}
                      fill={favorites[exp.id] ? '#e53e3e' : 'none'}
                      color="#e53e3e"
                      strokeWidth={2}
                    />
                  </button>
                </div>
                <div className="p-2 sm:p-3 flex flex-col gap-1">
                  <h3 className="text-sm sm:text-base font-semibold text-gray-900 mb-0.5 line-clamp-1">{exp.title}</h3>
                  <p className="text-gray-600 text-xs mb-1 line-clamp-2">{exp.description}</p>
                  <div className="flex items-center gap-1 text-[10px] sm:text-[11px] text-gray-500 mb-1">
                    <span className="bg-gray-100 px-1 sm:px-1.5 py-0.5 rounded-full">
                      {exp.locationName || '-'}
                    </span>
                    <span className="bg-gray-100 px-1 sm:px-1.5 py-0.5 rounded-full">
                      {exp.duration}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[#327d81] font-semibold text-xs sm:text-sm">${exp.price}</span>
                  </div>
                </div>
              </a>
            </Link>
          ))}
        </div>

        {/* Right Navigation Button */}
        <button
          onClick={scrollRight}
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 z-10 button-hover"
          aria-label="Next"
          style={{ marginRight: '-16px' }}
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
