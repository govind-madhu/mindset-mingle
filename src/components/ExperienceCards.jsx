'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart } from 'lucide-react';

const dummyExperiences = [
  // Updated with original images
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
];

export default function ExperienceCards({ experiences = dummyExperiences }) {
  const [startIdx, setStartIdx] = useState(0);
  const [favorites, setFavorites] = useState(
    experiences.reduce((acc, exp) => {
      acc[exp.id] = exp.isFavorite || false;
      return acc;
    }, {})
  );
  const [activeCountry, setActiveCountry] = useState('All Countries');
  const cardsToShow = 6;

  const countries = [
    'All Countries',
    ...new Set(experiences.map((exp) => exp.locationName.split(',').pop().trim())),
  ];

  const handlePrev = () => {
    setStartIdx((prev) => Math.max(prev - cardsToShow, 0));
  };

  const handleNext = () => {
    setStartIdx((prev) =>
      Math.min(prev + cardsToShow, Math.max(0, filteredExperiences.length - cardsToShow))
    );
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
    <div className="relative w-full bg-white px-2 py-1 overflow-hidden">
      <div className="flex space-x-2 overflow-x-auto mb-4 scrollbar-hide">
        {countries.map((country) => (
          <button
            key={country}
            onClick={() => {
              setActiveCountry(country);
              setStartIdx(0);
            }}
            className={`px-3 py-1 rounded-full text-xs whitespace-nowrap ${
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
      <h3 className="text-xl font-bold text-gray-800 mb-4">{headingText}</h3>

      <div className="relative">
        {/* Left Navigation Button */}
        <button
          onClick={handlePrev}
          disabled={startIdx === 0}
          className="absolute left-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 disabled:opacity-50 z-10"
          aria-label="Previous"
          style={{ marginLeft: '-24px' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex gap-4 pb-2 mx-8 scrollbar-hide">
          {filteredExperiences.slice(startIdx, startIdx + cardsToShow).map((exp) => (
            <Link key={exp.id} href={`/experiences/1`} passHref legacyBehavior>
              <a className="min-w-[220px] max-w-[240px] bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow relative block">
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
                    className="absolute top-2 right-2 bg-white/80 rounded-full p-1 hover:bg-white shadow"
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
                <div className="p-3 flex flex-col gap-1">
                  <h3 className="text-base font-semibold text-gray-900 mb-0.5 line-clamp-1">{exp.title}</h3>
                  <p className="text-gray-600 text-xs mb-1 line-clamp-2">{exp.description}</p>
                  <div className="flex items-center gap-1 text-[11px] text-gray-500 mb-1">
                    <span className="bg-gray-100 px-1.5 py-0.5 rounded-full">
                      {exp.locationName || '-'}
                    </span>
                    <span className="bg-gray-100 px-1.5 py-0.5 rounded-full">
                      {exp.duration}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[#327d81] font-semibold text-sm">${exp.price}</span>
                  </div>
                </div>
              </a>
            </Link>
          ))}
        </div>

        {/* Right Navigation Button */}
        <button
          onClick={handleNext}
          disabled={startIdx + cardsToShow >= filteredExperiences.length}
          className="absolute right-0 top-1/2 -translate-y-1/2 bg-white border border-gray-300 rounded-full p-1 shadow hover:bg-gray-100 disabled:opacity-50 z-10"
          aria-label="Next"
          style={{ marginRight: '-24px' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
