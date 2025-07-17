
// import { useState, useEffect } from 'react';
// import Image from 'next/image';
// import Link from 'next/link';
// import { useRouter } from 'next/navigation';

// export default function EventPage({ params }: { params: { id: string } }) {
//   const router = useRouter();
//   const [event, setEvent] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [showRegistration, setShowRegistration] = useState(false);
//   const [registrationComplete, setRegistrationComplete] = useState(false);

//   useEffect(() => {
//     async function fetchEvent() {
//       setLoading(true);
//       setError('');
//       try {
//         const res = await fetch(`/api/events/${params.id}`);
//         if (!res.ok) throw new Error('Event not found');
//         const data = await res.json();
//         setEvent(data);
//       } catch (e: any) {
//         setError(e.message || 'Unknown error');
//       } finally {
//         setLoading(false);
//       }
//     }
//     if (params.id) fetchEvent();
//   }, [params.id]);

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-gray-50 py-12 flex items-center justify-center">
//         <span className="text-gray-500 text-lg">Loading...</span>
//       </div>
//     );
//   }

//   if (error || !event) {
//     return (
//       <div className="min-h-screen bg-gray-50 py-12">
//         <div className="container mx-auto px-4">
//           <div className="text-center">
//             <h1 className="text-2xl font-bold text-gray-900 mb-4">Event Not Found</h1>
//             <Link href="/" className="text-[#327d81] hover:text-[#2a6a6d]">
//               Return to Home
//             </Link>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   const handleRegistration = (e: React.FormEvent) => {
//     e.preventDefault();
//     setRegistrationComplete(true);
//   };

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Navigation */}
//       <div className="bg-white shadow-sm">
//         <div className="container mx-auto px-4 py-4">
//           <div className="flex items-center gap-4">
//             <Link 
//               href={event.country ? `/country/${event.country}` : '#'}
//               className="text-[#327d81] hover:text-[#2a6a6d] flex items-center gap-2"
//             >
//               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
//               </svg>
//               Back to {event.country ? (event.country.charAt(0).toUpperCase() + event.country.slice(1)) : 'Country'}
//             </Link>
//           </div>
//         </div>
//       </div>

//       {/* Hero Section */}
//       <div className="relative h-[400px]">
//         <Image
//           src={event.imageUrl || '/uploads/bali-cooking.jpg'}
//           alt={event.title}
//           fill
//           className="object-cover"
//         />
//         <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
//         <div className="absolute bottom-0 left-0 right-0 p-8">
//           <div className="container mx-auto">
//             <div className="flex items-center gap-2 mb-4">
//               <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
//                 {event.dateTime ? new Date(event.dateTime).toLocaleDateString() : ''}
//               </span>
//               <span className="px-3 py-1 bg-white/90 text-gray-900 rounded-full text-sm font-medium">
//                 {typeof event.location === 'object' && event.location !== null ? event.location.name : (event.location || '-')}
//               </span>
//             </div>
//             <h1 className="text-4xl font-bold text-white mb-4">{event.title}</h1>
//             <p className="text-white/90 text-lg max-w-2xl">{event.description}</p>
//           </div>
//         </div>
//       </div>

//       {/* Event Details */}
//       <div className="container mx-auto px-4 py-12">
//         <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
//           {/* Main Content */}
//           <div className="md:col-span-2">
//             <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
//               <h2 className="text-2xl font-semibold text-gray-900 mb-4">About This Event</h2>
//               <p className="text-gray-600 mb-6">{event.description}</p>
              
//               <h3 className="text-xl font-semibold text-gray-900 mb-4">Agenda</h3>
//               <ul className="space-y-3">
//                 {Array.isArray(event.agenda) && event.agenda.map((item: string, index: number) => (
//                   <li key={index} className="flex items-start gap-3">
//                     <span className="text-[#327d81] mt-1">
//                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//                       </svg>
//                     </span>
//                     <span className="text-gray-600">{item}</span>
//                   </li>
//                 ))}
//               </ul>
//             </div>
//           </div>

//           {/* Registration Sidebar */}
//           <div className="md:col-span-1">
//             <div className="bg-white rounded-xl shadow-sm p-6 sticky top-8">
//               <div className="flex items-center justify-between mb-4">
//                 <span className="text-2xl font-bold text-[#327d81]">{event.price === 0 ? 'Free' : `$${event.price}`}</span>
//                 {typeof event.maxParticipants === 'number' && typeof event.bookings === 'object' ? (
//                   <span className="text-gray-500">{event.maxParticipants - (event.bookings?.length || 0)} spots left</span>
//                 ) : null}
//               </div>

//               {!showRegistration && !registrationComplete ? (
//                 <button
//                   onClick={() => setShowRegistration(true)}
//                   className="w-full bg-[#327d81] text-white py-3 px-6 rounded-lg font-medium hover:bg-[#2a6a6d] transition-colors"
//                 >
//                   Register Now
//                 </button>
//               ) : registrationComplete ? (
//                 <div className="text-center">
//                   <div className="text-green-500 mb-4">
//                     <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
//                     </svg>
//                   </div>
//                   <h3 className="text-lg font-semibold text-gray-900 mb-2">Registration Complete!</h3>
//                   <p className="text-gray-600 mb-4">We've sent a confirmation email with event details.</p>
//                   <button
//                     onClick={() => setRegistrationComplete(false)}
//                     className="text-[#327d81] hover:text-[#2a6a6d] font-medium"
//                   >
//                     Register Another Person
//                   </button>
//                 </div>
//               ) : (
//                 <form onSubmit={handleRegistration} className="space-y-4">
//                   <div>
//                     <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
//                     <input
//                       type="text"
//                       required
//                       className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
//                     />
//                   </div>
//                   <div>
//                     <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
//                     <input
//                       type="email"
//                       required
//                       className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
//                     />
//                   </div>
//                   <div>
//                     <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
//                     <input
//                       type="tel"
//                       required
//                       className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
//                     />
//                   </div>
//                   <div>
//                     <label className="block text-sm font-medium text-gray-700 mb-1">Dietary Restrictions</label>
//                     <textarea
//                       className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-transparent"
//                       rows={3}
//                     />
//                   </div>
//                   <div className="flex gap-4">
//                     <button
//                       type="submit"
//                       className="flex-1 bg-[#327d81] text-white py-2 px-4 rounded-lg font-medium hover:bg-[#2a6a6d] transition-colors"
//                     >
//                       Submit
//                     </button>
//                     <button
//                       type="button"
//                       onClick={() => setShowRegistration(false)}
//                       className="flex-1 border border-gray-300 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-50 transition-colors"
//                     >
//                       Cancel
//                     </button>
//                   </div>
//                 </form>
//               )}

//               <div className="mt-6 pt-6 border-t border-gray-200">
//                 <h3 className="text-sm font-medium text-gray-900 mb-2">Organized by</h3>
//                 <p className="text-gray-600">{event.organizer || (event.host && (event.host.firstName + ' ' + event.host.lastName))}</p>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
'use client';

import React, { useState, useEffect } from "react";
import { FaCalendarAlt, FaClock, FaMapMarkerAlt, FaUsers } from "react-icons/fa";
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const event = {
  id: 2,
  title: "Street Art Walking Tour",
  date: "July 8, 2025",
  time: "10:00 AM - 12:00 PM",
  location: "Brooklyn, New York",
  price: "Free",
  description:
    "Explore the vibrant street art scene in Brooklyn with local artists and historians. Discover hidden murals, learn about the artists behind the works, and understand the cultural significance of street art in urban communities.",
  about:
    "Join us for an immersive journey through Brooklyn’s most dynamic neighborhoods as we explore the ever-evolving world of street art. This guided tour will take you through Bushwick, Williamsburg, and DUMBO, showcasing some of the most impressive murals and graffiti in New York City.",
  schedule: [
    { time: "10:00 AM", activity: "Meet at Bushwick Art Park" },
    { time: "10:15 AM", activity: "Introduction to Street Art History" },
    { time: "10:30 AM", activity: "Bushwick Mural Walk" },
    { time: "11:15 AM", activity: "Artist Meet & Greet" },
    { time: "11:45 AM", activity: "Community Art Project" },
    { time: "12:00 PM", activity: "Tour Conclusion & Q&A" },
  ],
  includes: [
    "Expert local guide",
    "Meet local artists",
    "Photo opportunities",
    "Street art map and booklet",
    "Community art participation",
    "Small group experience",
  ],
  host: {
    name: "Brooklyn Art Collective",
    avatar: "https://via.placeholder.com/50",
    description:
      "A community-driven organization promoting street art and urban culture in Brooklyn.",
  },
};

export default function EventDetailPage() {
  const [participants, setParticipants] = useState(1);

  return (
    <div className="bg-white px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Content */}
        <div className="lg:col-span-2">
          {/* Image */}
          <img
            src="https://www.shutterstock.com/image-vector/travel-event-design-260nw-402711751.jpg"
            alt={event.title}
            className="w-full rounded-lg mb-4 object-cover max-h-96"
          />

          {/* Title & Date */}
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2 break-words">
            {event.title}
          </h1>
          <p className="text-sm text-gray-500 mb-4">
            📅 {event.date} · 🕒 {event.time} · 📍 {event.location}
          </p>

          {/* Description */}
          <p className="text-gray-700 text-sm sm:text-base mb-4 leading-relaxed">
            {event.description}
          </p>

          <h2 className="text-lg font-medium mb-2">About This Event</h2>
          <p className="text-gray-700 text-sm sm:text-base mb-6 leading-relaxed">
            {event.about}
          </p>

          {/* Schedule */}
          <h2 className="text-lg font-medium mb-2">Event Schedule</h2>
          <ul className="mb-6">
            {event.schedule.map((item, idx) => (
              <li
                key={idx}
                className="flex flex-col sm:flex-row gap-1 sm:gap-3 text-sm mb-2"
              >
                <span className="font-medium text-gray-800 w-full sm:w-24">
                  {item.time}
                </span>
                <span className="text-gray-700">{item.activity}</span>
              </li>
            ))}
          </ul>

          {/* What's Included */}
          <h2 className="text-lg font-medium mb-2">What's Included</h2>
          <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1 mb-6">
            {event.includes.map((include, idx) => (
              <li key={idx}>{include}</li>
            ))}
          </ul>

          {/* Host */}
          <div className="flex items-start gap-3 mt-6">
            <img
              src={event.host.avatar}
              alt={event.host.name}
              className="w-12 h-12 rounded-full"
            />
            <div>
              <p className="font-medium text-gray-800">{event.host.name}</p>
              <p className="text-sm text-gray-500 leading-tight">
                {event.host.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}

<div className="border rounded-lg p-2 shadow-md lg:sticky lg:top-4 max-w-xs mx-auto">
  {/* Price */}
  <h3 className="text-lg font-bold text-teal-600 text-center mb-0.5">
    {event.price}
  </h3>
  <p className="text-center text-gray-500 text-xs mb-2">per person</p>

  {/* Event Details */}
  <div className="space-y-2 mb-3">
    <div className="flex items-start gap-2">
      <FaCalendarAlt className="text-teal-500 text-base" />
      <div>
        <p className="text-xs font-semibold leading-tight">{event.date}</p>
        <p className="text-[11px] text-gray-500 leading-tight">{event.time}</p>
      </div>
    </div>
    <div className="flex items-start gap-2">
      <FaClock className="text-teal-500 text-base" />
      <div>
        <p className="text-xs font-semibold leading-tight">Duration</p>
        <p className="text-[11px] text-gray-500 leading-tight">2 hours</p>
      </div>
    </div>
    <div className="flex items-start gap-2">
      <FaMapMarkerAlt className="text-teal-500 text-base" />
      <div>
        <p className="text-xs font-semibold leading-tight">Location</p>
        <p className="text-[11px] text-gray-500 leading-tight">{event.location}</p>
      </div>
    </div>
    <div className="flex items-start gap-2">
      <FaUsers className="text-teal-500 text-base" />
      <div>
        <p className="text-xs font-semibold leading-tight">Availability</p>
        <p className="text-[11px] text-gray-500 leading-tight">10 spots left</p>
      </div>
    </div>
  </div>

  {/* Participants Counter */}
  <div className="mb-2">
    <p className="text-xs font-medium mb-1">Number of Participants</p>
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setParticipants(Math.max(1, participants - 1))}
        className="w-7 h-7 flex items-center justify-center rounded bg-gray-200 hover:bg-gray-300 text-base font-bold"
        aria-label="Decrease"
      >
        -
      </button>
      <span className="text-base font-medium">{participants}</span>
      <button
        type="button"
        onClick={() => setParticipants(participants + 1)}
        className="w-7 h-7 flex items-center justify-center rounded bg-gray-200 hover:bg-gray-300 text-base font-bold"
        aria-label="Increase"
      >
        +
      </button>
    </div>
  </div>

  {/* Join Event Button */}
  <button className="w-full bg-teal-500 text-white py-1.5 rounded hover:bg-teal-600 text-xs mt-2">
    Join Event
  </button>

  {/* Free Cancellation Note */}
  <p className="text-[10px] text-center text-gray-400 mt-1">
    Free cancellation up to 2 hours before the event
  </p>
</div>

      </div>
    </div>
  );
}
