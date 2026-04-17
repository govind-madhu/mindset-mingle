import { CURRENCY_SYMBOL } from "@/lib/constants";
export interface Experience {
  id: string;
  title: string;
  description: string;
  price: string;
  duration: string;
  host: {
    name: string;
    avatar: string;
    bio: string;
  };
  image: string;
  category: string;
  includes: string[];
  rating: number;
  reviewCount: number;
  location: string;
}

export interface Location {
  id: string;
  name: string;
  image: string;
  description: string;
  experiences: Experience[];
}

export interface Country {
  id: string;
  name: string;
  image: string;
  description: string; // 🌟 Added this
  locations: Location[];
}
export const countries: Country[] = [
  {
    id: 'india',
    name: 'India',
    image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop',
    description: 'India is a land of vibrant traditions, diverse landscapes, and rich cultural heritage.', // 🌟 New
    locations: [
      {
        id: 'kerala',
        name: 'Kerala',
        image: 'https://images.unsplash.com/photo-1600666833854-d0b3e3dd8eac?w=800&h=600&fit=crop',
        description: 'Kerala is famous for its tranquil backwaters, lush greenery, and vibrant culture.',
        experiences: [
          {
            id: 'kerala-cooking',
            title: 'Traditional Kerala Cooking Class',
            description: 'Learn authentic Kerala cuisine from local chefs',
            price: `${CURRENCY_SYMBOL}45`,
            duration: '3 hours',
            host: {
              name: 'Chef Rajesh',
              avatar: '/images/avatars/rajesh.jpg',
              bio: 'Expert in traditional Kerala cuisine.',
            },
            image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
            category: 'Food & Drink',
            includes: ['Market tour', 'Cooking class', 'Meal'],
            rating: 4.9,
            reviewCount: 127,
            location: 'Kerala, India'
          },
          {
            id: 'kerala-backwater-stay',
            title: 'Luxury Houseboat Stay',
            description: 'Experience the serene backwaters of Kerala in a traditional houseboat',
            price: `${CURRENCY_SYMBOL}200`,
            duration: '2 days',
            host: {
              name: 'Chef Rajesh',
              avatar: '/images/avatars/rajesh.jpg',
              bio: 'Expert in traditional Kerala cuisine.',
            },
            image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
            category: 'Experiential Stay',
            includes: ['Private houseboat', 'All meals', 'Sunset cruise', 'Fishing experience'],
            rating: 4.8,
            reviewCount: 89,
            location: 'Kerala, India'
          }
        ]
      }
    ]
  },
  {
    id: 'thailand',
    name: 'Thailand',
    image: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&h=600&fit=crop',
    description: 'Thailand offers exotic beaches, ornate temples, and a rich street food culture.', // 🌟 New
    locations: [
      {
        id: 'bangkok',
        name: 'Bangkok',
        image: 'https://images.unsplash.com/photo-1584143989740-5d6b5f5c262b?w=800&h=600&fit=crop',
        description: 'Bangkok is a vibrant city known for its street life, temples, and floating markets.',
        experiences: [
          {
            id: 'bangkok-temple',
            title: 'Temple Tour & Meditation',
            description: 'Explore ancient temples and learn meditation',
            price: `${CURRENCY_SYMBOL}35`,
            duration: '4 hours',
            host: {
              name: 'Chef Rajesh',
              avatar: '/images/avatars/rajesh.jpg',
              bio: 'Expert in traditional Kerala cuisine.',
            },
            image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=800&h=600&fit=crop',
            category: 'Culture & History',
            includes: ['Temple visits', 'Meditation session', 'Traditional tea'],
            rating: 4.8,
            reviewCount: 98,
            location: 'Bangkok, Thailand'
          },
          {
            id: 'bangkok-floating-market-stay',
            title: 'Floating Market Homestay',
            description: 'Stay with a local family in the heart of Bangkok\'s famous floating market',
            price: `${CURRENCY_SYMBOL}150`,
            duration: '2 days',
            host: {
              name: 'Chef Rajesh',
              avatar: '/images/avatars/rajesh.jpg',
              bio: 'Expert in traditional Kerala cuisine.',
            },
            image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=800&h=600&fit=crop',
            category: 'Experiential Stay',
            includes: ['Traditional homestay', 'Market tour', 'Cooking class', 'Boat rides'],
            rating: 4.9,
            reviewCount: 112,
            location: 'Bangkok, Thailand'
          }
        ]
      }
    ]
  }
];
