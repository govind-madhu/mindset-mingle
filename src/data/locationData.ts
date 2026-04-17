import { CURRENCY_SYMBOL } from "@/lib/constants";
export interface Experience {
  id: string;
  title: string;
  description: string;
  image: string;
  duration: string;
  price: string;
  rating: number;
  reviews: number;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  description: string;
  image: string;
}

export interface Highlight {
  title: string;
  icon: string;
  description: string;
}

export interface Location {
  name: string;
  description: string;
  image: string;
  highlights: Highlight[];
  experiences: Experience[];
  upcomingEvents: Event[];
}

// export const locationData: Record<string, Location> = {
//   delhi: {
//     name: 'Delhi',
//     description:
//       'The heart of India, where ancient traditions meet modern life. Experience the perfect blend of historical monuments, vibrant markets, and contemporary culture.',
//     image:
//       'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=1200&h=600&fit=crop',
//     highlights: [
//       {
//         title: 'Historical Monuments',
//         icon: '🏛️',
//         description: 'Explore ancient forts and monuments',
//       },
//       {
//         title: 'Street Food',
//         icon: '🍽️',
//         description: 'Taste authentic local cuisine',
//       },
//       {
//         title: 'Shopping',
//         icon: '🛍️',
//         description: 'Discover traditional markets',
//       },
//       {
//         title: 'Cultural Heritage',
//         icon: '🎭',
//         description: 'Experience rich traditions',
//       },
//     ],
//     experiences: [
//       {
//         id: 'delhi-food-tour',
//         title: 'Old Delhi Food Tour',
//         description:
//           "Explore the culinary delights of Old Delhi with our expert guide. Taste authentic street food and learn about the city's rich food culture.",
//         image:
//           'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop',
//         duration: '3 hours',
//         price: `${CURRENCY_SYMBOL}25`,
//         rating: 4.8,
//         reviews: 156,
//       },
//       {
//         id: 'delhi-heritage-walk',
//         title: 'Heritage Walk',
//         description:
//           "Discover the historical monuments of Delhi, including Red Fort, Jama Masjid, and Chandni Chowk. Learn about the city's rich history and architecture.",
//         image:
//           'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop',
//         duration: '4 hours',
//         price: `${CURRENCY_SYMBOL}30`,
//         rating: 4.7,
//         reviews: 203,
//       },
//       {
//         id: 'delhi-shopping-tour',
//         title: 'Shopping Tour',
//         description:
//           "Experience Delhi's famous markets, from traditional bazaars to modern shopping malls. Find unique souvenirs and local crafts.",
//         image:
//           'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800&h=600&fit=crop',
//         duration: '5 hours',
//         price: `${CURRENCY_SYMBOL}35`,
//         rating: 4.6,
//         reviews: 178,
//       },
//     ],
//     upcomingEvents: [
//       {
//         id: 'delhi-food-festival',
//         title: 'Delhi Food Festival',
//         date: 'July 15, 2024',
//         description:
//           "A celebration of Delhi's diverse culinary heritage featuring top chefs and street food vendors.",
//         image:
//           'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&h=600&fit=crop',
//       },
//       {
//         id: 'delhi-cultural-show',
//         title: 'Cultural Show',
//         date: 'July 20, 2024',
//         description:
//           "Experience traditional dance, music, and art performances showcasing Delhi's rich cultural heritage.",
//         image:
//           'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop',
//       },
//     ],
//   },
// };