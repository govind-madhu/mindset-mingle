'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// This would typically come from a database or API
const events = {
  'travel-meetup-southeast-asia': {
    id: 'travel-meetup-southeast-asia',
    title: 'Travel Meetup: Southeast Asia',
    date: 'June 15, 2024',
     country: 'thailand', 
    location: 'Bangkok',
    description: 'Join us for an evening of travel stories, tips, and networking with fellow travelers who have explored Southeast Asia.',
    price: 'Free',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&h=600&fit=crop',
    capacity: 50,
    remainingSpots: 35,
    organizer: 'Travel Enthusiasts Club',
    agenda: [
      '6:00 PM - Welcome & Networking',
      '6:30 PM - Travel Stories Sharing',
      '7:30 PM - Q&A Session',
      '8:00 PM - Social Mixer'
    ]
  },
  'indian-cuisine-workshop': {
    id: 'indian-cuisine-workshop',
    title: 'Cultural Workshop: Indian Cuisine',
    date: 'June 20, 2024',
    location: 'Delhi',
    country: 'india',
    description: 'Learn to cook authentic Indian dishes from our expert chef and discover the rich culinary traditions of India.',
    price: '$45',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
    capacity: 20,
    remainingSpots: 12,
    organizer: 'Culinary Arts Institute',
    agenda: [
      '2:00 PM - Introduction to Indian Spices',
      '2:30 PM - Cooking Demonstration',
      '3:30 PM - Hands-on Cooking Session',
      '5:00 PM - Tasting & Feedback'
    ]
  },
  'yoga-retreat-rishikesh': {
    id: 'yoga-retreat-rishikesh',
    title: 'Yoga & Meditation Retreat',
    date: 'July 5, 2024',
    location: 'Rishikesh',
    country: 'india',
    description: 'Immerse yourself in the ancient practice of yoga and meditation in the spiritual capital of India.',
    price: '$299',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop',
    capacity: 15,
    remainingSpots: 8,
    organizer: 'Himalayan Yoga Center',
    agenda: [
      '6:00 AM - Morning Yoga',
      '8:00 AM - Breakfast',
      '10:00 AM - Meditation Session',
      '2:00 PM - Afternoon Workshop',
      '5:00 PM - Evening Practice'
    ]
  }
};

export default function EventPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const event = events[params.id as keyof typeof events];

  if (!event) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Event Not Found</h1>
            <Link href="/" className="text-[#327d81] hover:text-[#2a6a6d]">
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    setRegistrationComplete(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <div className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link 
              href={`/country/${event.country}`}
              className="text-[#327d81] hover:text-[#2a6a6d] flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to {event.country.charAt(0).toUpperCase() + event.country.slice(1)}
            </Link>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative h-[400px]">
        <Image
          src={event.image}
          alt={event.title}
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="container mx-auto">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                {event.date}
              </span>
              <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                {event.location}
              </span>
            </div>
            <h1 className="text-4xl font-bold text-white mb-4">{event.title}</h1>
            <p className="text-white/90 text-lg max-w-2xl">{event.description}</p>
          </div>
        </div>
      </div>

      {/* Event Details */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Main Content */}
          <div className="md:col-span-2">
            <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">About This Event</h2>
              <p className="text-gray-600 mb-6">{event.description}</p>
              
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Agenda</h3>
              <ul className="space-y-3">
                {event.agenda.map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="text-[#327d81] mt-1">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                    <span className="text-gray-600">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Registration Sidebar */}
          <div className="md:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-8">
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl font-bold text-[#327d81]">{event.price}</span>
                <span className="text-gray-500">{event.remainingSpots} spots left</span>
              </div>

              {!showRegistration && !registrationComplete ? (
                <button
                  onClick={() => setShowRegistration(true)}
                  className="w-full bg-[#327d81] text-white py-3 px-6 rounded-lg font-medium hover:bg-[#2a6a6d] transition-colors"
                >
                  Register Now
                </button>
              ) : registrationComplete ? (
                <div className="text-center">
                  <div className="text-green-500 mb-4">
                    <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Registration Complete!</h3>
                  <p className="text-gray-600 mb-4">We've sent a confirmation email with event details.</p>
                  <button
                    onClick={() => setRegistrationComplete(false)}
                    className="text-[#327d81] hover:text-[#2a6a6d] font-medium"
                  >
                    Register Another Person
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRegistration} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dietary Restrictions</label>
                    <textarea
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="submit"
                      className="flex-1 bg-[#327d81] text-white py-2 px-4 rounded-lg font-medium hover:bg-[#2a6a6d] transition-colors"
                    >
                      Submit
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRegistration(false)}
                      className="flex-1 border border-gray-300 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-sm font-medium text-gray-900 mb-2">Organized by</h3>
                <p className="text-gray-600">{event.organizer}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 