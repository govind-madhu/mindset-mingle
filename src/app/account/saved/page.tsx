'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { MapPin, Clock, Users, Heart, Calendar } from 'lucide-react';

export default function SavedExperiencesPage() {
  const [savedExperiences, setSavedExperiences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // const [savedExperiences, setSavedExperiences] = useState([
  //   {
  //     id: 1,
  //     title: 'Kerala Cooking Class',
  //     location: 'Kochi, India',
  //     duration: '3 hours',
  //     groupSize: '2-6 people',
  //     price: '$45',
  //     image: 'https://source.unsplash.com/400x300/?cooking',
  //     date: '2024-07-15',
  //   },
  //   {
  //     id: 2,
  //     title: 'Bangkok Temple Tour',
  //     location: 'Bangkok, Thailand',
  //     duration: '4 hours',
  //     groupSize: '2-8 people',
  //     price: '$35',
  //     image: 'https://source.unsplash.com/400x300/?temple',
  //     date: '2024-08-20',
  //   },
  // ]);

  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        const res = await fetch('/api/experiences/featured');
        if (!res.ok) throw new Error('Failed to fetch experiences');
        const data = await res.json();
        setSavedExperiences(data);
      } catch (err) {
        setSavedExperiences([]);
      } finally {
        setLoading(false);
      }
    };
    fetchExperiences();
  }, []);

  const removeExperience = (id: number) => {
    setSavedExperiences(savedExperiences.filter((exp) => exp.id !== id));
  };

  return (
  <div className='ml-6'>
    <div className="md:flex md:items-center md:justify-between mb-6">
      <div className="flex-1 min-w-0 mt-6">
        <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
          Saved Experiences
        </h2>
      </div>
    </div>

    {loading ? (
      <div className="text-center py-12">Loading...</div>
    ) : savedExperiences.length === 0 ? (
      <div className="text-center py-12">
        <Heart className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No saved experiences</h3>
        <p className="mt-1 text-sm text-gray-500">
          Start saving experiences you're interested in.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {savedExperiences.map((experience) => (
          <div
            key={experience.id}
            className="bg-white overflow-hidden shadow rounded-lg mb-6"
          >
            <div className="relative h-48">
              <Image
                src={experience.imageUrl}
                alt={experience.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">
                  {experience.title}
                </h3>
                <button
                  onClick={() => removeExperience(experience.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </button>
              </div>
              <div className="mt-2 space-y-2">
                <div className="flex items-center text-sm text-gray-500">
                  <MapPin className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                  {experience.location}
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Clock className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                  {experience.duration}
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Users className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                  {experience.includes?.join(', ')}
                </div>
                {/* Optionally add more fields */}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-lg font-medium text-gray-900">
                  ${experience.price}
                </span>
                <button
                  type="button"
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Book Now
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);
} 