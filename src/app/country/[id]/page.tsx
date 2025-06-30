"use client";

import { countries } from "@/data/countries";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";

interface CountryPageProps {
  params: {
    id: string;
  };
}

// This would typically come from a database or API
const countryEvents = {
  india: {
    name: "India",
    description:
      "Discover the rich cultural heritage and diverse experiences of India.",
    image:
      "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=1200&h=600&fit=crop",
    locations: [
      {
        name: "Delhi",
        description:
          "The heart of India, where ancient traditions meet modern life.",
        image:
          "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800&h=600&fit=crop",
        experiences: [
          {
            id: "delhi-food-tour",
            title: "Old Delhi Food Tour",
            description: "Explore the culinary delights of Old Delhi",
            image:
              "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop",
            price: 25, // 👈 Add this!
          },
          {
            id: "delhi-heritage-walk",
            title: "Heritage Walk",
            description: "Discover the historical monuments of Delhi",
            image:
              "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop",
          },
        ],
      },
      {
        name: "Rishikesh",
        description:
          "The yoga capital of the world, nestled in the foothills of the Himalayas.",
        image:
          "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop",
        experiences: [
          {
            id: "rishikesh-yoga",
            title: "Yoga Retreat",
            description: "Immerse yourself in yoga and meditation",
            image:
              "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop",
          },
          {
            id: "rishikesh-river-rafting",
            title: "River Rafting",
            description: "Experience the thrill of white water rafting",
            image:
              "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop",
          },
        ],
      },
      {
        name: "Jaipur",
        description:
          "The Pink City, known for its stunning palaces and rich cultural heritage.",
        image:
          "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&h=600&fit=crop",
        experiences: [
          {
            id: "jaipur-palace-tour",
            title: "Palace Tour",
            description: "Visit the magnificent palaces of Jaipur",
            image:
              "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&h=600&fit=crop",
          },
          {
            id: "jaipur-craft-workshop",
            title: "Traditional Craft Workshop",
            description: "Learn traditional Rajasthani crafts",
            image:
              "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&h=600&fit=crop",
          },
        ],
      },
    ],
    events: [
      {
        id: "indian-cuisine-workshop",
        title: "Cultural Workshop: Indian Cuisine",
        date: "June 20, 2024",
        location: "Delhi",
        description:
          "Learn to cook authentic Indian dishes from our expert chef and discover the rich culinary traditions of India.",
        price: "$45",
        image:
          "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop",
        capacity: 20,
        remainingSpots: 12,
        organizer: "Culinary Arts Institute",
        agenda: [
          "2:00 PM - Introduction to Indian Spices",
          "2:30 PM - Cooking Demonstration",
          "3:30 PM - Hands-on Cooking Session",
          "5:00 PM - Tasting & Feedback",
        ],
      },
      {
        id: "yoga-retreat-rishikesh",
        title: "Yoga & Meditation Retreat",
        date: "July 5, 2024",
        location: "Rishikesh",
        description:
          "Immerse yourself in the ancient practice of yoga and meditation in the spiritual capital of India.",
        price: "$299",
        image:
          "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&h=600&fit=crop",
        capacity: 15,
        remainingSpots: 8,
        organizer: "Himalayan Yoga Center",
        agenda: [
          "6:00 AM - Morning Yoga",
          "8:00 AM - Breakfast",
          "10:00 AM - Meditation Session",
          "2:00 PM - Afternoon Workshop",
          "5:00 PM - Evening Practice",
        ],
      },
    ],
  },
};

export default function CountryPage({ params }: CountryPageProps) {
  const country = countryEvents[params.id as keyof typeof countryEvents];

  if (!country) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Country Not Found
            </h1>
            <Link href="/" className="text-[#327d81] hover:text-[#2a6a6d]">
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <Navigation />

      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src={country.image}
            alt={country.name}
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/80" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-white leading-tight drop-shadow-lg">
            Discover {country.name}
            <span className="block text-[#327d81] mt-2 drop-shadow-md">
              Experience Authentic Culture
            </span>
          </h1>
          <p className="text-xl md:text-2xl mb-12 text-gray-100 max-w-3xl mx-auto leading-relaxed drop-shadow-md">
            {country.description}
          </p>

          {/* Search and CTA Section */}
          <div className="flex flex-col md:flex-row gap-6 justify-center items-center">
            <div className="w-full md:w-auto flex-1 max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  placeholder={`Explore ${country.name} experiences`}
                  className="w-full px-6 py-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#327d81]"
                />
                <button className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#327d81] p-3 rounded-full hover:bg-[#3d8d91] transition-colors">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              </div>
            </div>
            <Link
              href="#featured-experiences"
              className="bg-[#327d81] text-white px-8 py-4 text-lg font-semibold rounded-lg hover:bg-[#3d8d91] transition-colors"
            >
              View Experiences
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 text-center my-8 shadow-lg">
        <h2 className="text-xl font-semibold text-[#13294b]">
          {country.locations.length} Destinations •{" "}
          {country.locations.reduce(
            (acc, loc) => acc + loc.experiences.length,
            0
          )}{" "}
          Experiences • 24/7 Local Support
        </h2>
      </div>

      {/* Featured Destinations */}
      <section id="destinations" className="py-20 bg-gray-50">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Popular Destinations
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Explore the most captivating locations in {country.name} and
              discover unique experiences in each destination.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {country.locations.map((location) => (
              <div
                key={location.name}
                className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
              >
                <div className="relative h-64">
                  <Image
                    src={location.image}
                    alt={location.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-semibold mb-3">
                    {location.name}
                  </h3>
                  <p className="text-gray-600 mb-4">{location.description}</p>
                  <Link
                    href={`/location/${location.name
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                    className="inline-flex items-center text-[#327d81] font-medium hover:text-[#3d8d91] transition-colors"
                  >
                    Explore Experiences
                    <svg
                      className="w-4 h-4 ml-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Experiences */}
      <section id="experiences" className="py-20">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Popular Experiences
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Immerse yourself in authentic experiences that showcase the rich
              culture and traditions of {country.name}.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {country.locations.flatMap((location) =>
              location.experiences.map((experience) => (
                <div
                  key={experience.id}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
                >
                  <div className="relative h-64">
                    <Image
                      src={experience.image}
                      alt={experience.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="text-2xl font-semibold mb-3">
                      {experience.title}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {experience.description}
                    </p>
                    <div className="flex justify-between items-center">
                      <span className="text-[#327d81] font-semibold">
                        ${experience.price}
                      </span>
                      <Link
                        href={`/experience/${experience.id}`}
                        className="inline-flex items-center text-[#327d81] font-medium hover:text-[#3d8d91] transition-colors"
                      >
                        Learn More
                        <svg
                          className="w-4 h-4 ml-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Special Events */}
      <section id="events" className="py-20 bg-gray-50">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Special Events
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Join us for unique events and celebrations that bring the culture
              of {country.name} to life.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {country.events.map((event) => (
              <Link
                href={`/event/${event.id}`}
                key={event.id}
                className="group bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow duration-300"
              >
                <div className="relative h-48 rounded-t-xl overflow-hidden">
                  <Image
                    src={event.image}
                    alt={event.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                        {event.date}
                      </span>
                      <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
                        {event.location}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-white">
                      {event.title}
                    </h3>
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-gray-600 mb-4 line-clamp-2">
                    {event.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-[#327d81] font-semibold">
                      {event.price}
                    </span>
                    <span className="text-gray-500 text-sm">
                      {event.remainingSpots} spots left
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-[#327d81] text-white">
        <div className="container mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">
            Ready to Explore {country.name}?
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto">
            Join us on an unforgettable journey through {country.name}'s most
            iconic destinations and hidden gems.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              href="#destinations"
              className="bg-white text-[#327d81] px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              View Destinations
            </Link>
            <Link
              href="#experiences"
              className="bg-[#3d8d91] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#4a9da1] transition-colors"
            >
              Browse Experiences
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
