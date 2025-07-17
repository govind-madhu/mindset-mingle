'use client';
// import { useState, useEffect } from 'react';
// import { useParams, notFound } from 'next/navigation';
// import Image from 'next/image';
// import { countries } from '@/data/countries';
// import Link from 'next/link';
// import Navigation from '@/components/Navigation';
// import Footer from '@/components/Footer';

// interface Experience {
//   id: string;
//   title: string;
//   description: string;
//   price: number;
//   location: string;
//   image: string;
//   rating: number;
//   host: {
//     name: string;
//     avatar: string;
//     bio: string;
//   };
//   duration: string;
//   maxGroupSize: number;
//   includes: string[];
//   requirements: string[];
//   packages: {
//     id: string;
//     name: string;
//     price: number;
//     description: string;
//     highlights: string[];
//     duration: string;
//     maxGroupSize: number;
//   }[];
// }

// interface ExperiencePageProps {
//   params: {
//     id: string;
//   };
// }

// export default function ExperiencePage({ params }: ExperiencePageProps) {
//   const [selectedDate, setSelectedDate] = useState<string>('');
//   const [numGuests, setNumGuests] = useState<number>(1);
//   const [activeTab, setActiveTab] = useState<'overview' | 'reviews'>('overview');
//   const [selectedPackage, setSelectedPackage] = useState<string>('');
//   const [showBookingModal, setShowBookingModal] = useState<boolean>(false);

//   // Find the experience in the countries data
//   let experience = null;
//   let country = null;
//   let location = null;

//   for (const c of countries) {
//     for (const l of c.locations) {
//       const exp = l.experiences.find(e => e.id === params.id);
//       if (exp) {
//         experience = exp;
//         country = c;
//         location = l;
//         break;
//       }
//     }
//     if (experience) break;
//   }

//   if (!experience || !country || !location) {
//     notFound();
//   }

//   // Add packages to the experience
//   experience = {
//     ...experience,
//     whatToBring: [
//       'Comfortable clothes',
//       'Notebook and pen',
//       'Camera',
//       'Reusable water bottle'
//     ],
//     packages: [
//       {
//         id: 'basic',
//         name: 'Basic Package',
//         price: 45,
//         description: 'Perfect for beginners, learn the basics of Kerala cooking with our most popular dishes.',
//         highlights: [
//           '3 traditional dishes',
//           'Basic cooking techniques',
//           'Recipe booklet',
//           'Group cooking session'
//         ],
//         duration: '3 hours',
//         maxGroupSize: 8
//       },
//       {
//         id: 'premium',
//         name: 'Premium Package',
//         price: 75,
//         description: 'An enhanced experience with more dishes and personalized attention from the chef.',
//         highlights: [
//           '5 traditional dishes',
//           'Advanced cooking techniques',
//           'Personalized guidance',
//           'Premium ingredients',
//           'Take-home spice kit'
//         ],
//         duration: '4 hours',
//         maxGroupSize: 6
//       },
//       {
//         id: 'private',
//         name: 'Private Package',
//         price: 150,
//         description: 'Exclusive one-on-one cooking session with the chef, perfect for special occasions.',
//         highlights: [
//           'Customized menu',
//           'Private kitchen access',
//           'One-on-one instruction',
//           'Premium ingredients',
//           'Professional photos',
//           'Gourmet lunch/dinner'
//         ],
//         duration: '5 hours',
//         maxGroupSize: 2
//       }
//     ]
//   };

//   // Sample gallery images
//   const galleryImages = [
//     experience.image,
//     '/images/experiences/kerala-market.jpg',
//     '/images/experiences/kerala-food.jpg',
//     '/images/experiences/kerala-cooking-class.jpg',
//   ];

//   // Sample reviews
//   const reviews = [
//     {
//       id: 1,
//       name: 'Sarah Johnson',
//       rating: 5,
//       date: '2024-03-15',
//       comment: 'An amazing experience! The host was incredibly knowledgeable and made the whole cooking process fun and engaging.',
//       avatar: '/images/avatars/sarah.jpg'
//     },
//     {
//       id: 2,
//       name: 'Michael Chen',
//       rating: 4,
//       date: '2024-03-10',
//       comment: 'Great way to learn about local cuisine. The market visit was a highlight.',
//       avatar: '/images/avatars/michael.jpg'
//     }
//   ];

//   return (
//     <div className="min-h-screen bg-gray-50">
//       <Navigation />
      
//       {/* Hero Section */}
//       <div className="relative h-[90vh]">
//         <Image
//           src={experience.image}
//           alt={experience.title}
//           fill
//           className="object-cover"
//           priority
//         />
//         <div className="absolute inset-0 bg-black/50" />
//         <div className="absolute inset-0 flex items-center">
//           <div className="container mx-auto px-4">
//             <div className="max-w-3xl">
//               <div className="inline-block px-4 py-2 bg-white/10 backdrop-blur-md rounded-full text-white text-sm mb-6">
//                 {location.name}, {country.name}
//               </div>
//               <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
//                 {experience.title}
//               </h1>
//               <p className="text-xl text-white/90 mb-8 max-w-2xl">
//                 {experience.description}
//               </p>
//               <button
//                 onClick={() => setShowBookingModal(true)}
//                 className="bg-[#327d81] text-white px-8 py-4 rounded-full text-lg font-medium hover:bg-[#2a6a6d] transition-colors"
//               >
//                 Book Now
//               </button>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Main Content */}
//       <div className="container mx-auto px-4 py-16">
//         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
//           {/* Left Column - Main Content */}
//           <div className="lg:col-span-2">
//             {/* Tabs */}
//             <div className="flex space-x-8 mb-12 border-b">
//               <button
//                 onClick={() => setActiveTab('overview')}
//                 className={`pb-4 font-medium text-lg ${
//                   activeTab === 'overview'
//                     ? 'text-[#327d81] border-b-2 border-[#327d81]'
//                     : 'text-gray-500 hover:text-gray-700'
//                 }`}
//               >
//                 Overview
//               </button>
//               <button
//                 onClick={() => setActiveTab('reviews')}
//                 className={`pb-4 font-medium text-lg ${
//                   activeTab === 'reviews'
//                     ? 'text-[#327d81] border-b-2 border-[#327d81]'
//                     : 'text-gray-500 hover:text-gray-700'
//                 }`}
//               >
//                 Reviews
//               </button>
//             </div>

//             {activeTab === 'overview' ? (
//               <>
//                 {/* What you'll do */}
//                 <div className="mb-16">
//                   <h2 className="text-3xl font-bold text-gray-900 mb-6">What you'll do</h2>
//                   <div className="prose prose-lg max-w-none">
//                     <p className="text-gray-600 leading-relaxed">
//                       {experience.description}
//                     </p>
//                   </div>
//                 </div>

//                 {/* What's included */}
//                 <div className="mb-16">
//                   <h2 className="text-3xl font-bold text-gray-900 mb-6">What's included</h2>
//                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
//                     <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
//                       <h3 className="text-2xl font-semibold text-[#327d81] mb-6 flex items-center gap-3">
//                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
//                         </svg>
//                         Included
//                       </h3>
//                       <ul className="space-y-4">
//                         {experience.includes?.map((item, index) => (
//                           <li key={index} className="flex items-start text-gray-600">
//                             <svg className="w-5 h-5 text-[#327d81] mt-1 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
//                             </svg>
//                             <span>{item}</span>
//                           </li>
//                         ))}
//                       </ul>
//                     </div>
//                     <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
//                       <h3 className="text-2xl font-semibold text-[#327d81] mb-6 flex items-center gap-3">
//                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
//                         </svg>
//                         What to bring
//                       </h3>
//                       <ul className="space-y-4">
//                         {experience.whatToBring?.map((item, index) => (
//                           <li key={index} className="flex items-start text-gray-600">
//                             <svg className="w-5 h-5 text-[#327d81] mt-1 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
//                             </svg>
//                             <span>{item}</span>
//                           </li>
//                         ))}
//                       </ul>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Host Section */}
//                 <div className="mb-16">
//                   <h2 className="text-3xl font-bold text-gray-900 mb-6">Your Host</h2>
//                   <div className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
//                     <div className="flex items-start space-x-6">
//                       <div className="relative h-24 w-24 rounded-full overflow-hidden flex-shrink-0">
//                         <Image
//                           src={experience.host?.avatar || '/images/avatars/default-host.jpg'}
//                           alt={experience.host?.name || 'Host'}
//                           fill
//                           className="object-cover"
//                         />
//                       </div>
//                       <div>
//                         <h3 className="text-2xl font-semibold text-gray-900 mb-3">
//                           {experience.host?.name || 'Local Expert'}
//                         </h3>
//                         <p className="text-gray-600 leading-relaxed">
//                           {experience.host?.bio || 'Experienced local guide with a passion for sharing authentic experiences.'}
//                         </p>
//                       </div>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Gallery */}
//                 <div className="mb-16">
//                   <h2 className="text-3xl font-bold text-gray-900 mb-6">Gallery</h2>
//                   <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
//                     {galleryImages.map((image, index) => (
//                       <div key={index} className="relative aspect-square rounded-2xl overflow-hidden group">
//                         <Image
//                           src={image}
//                           alt={`Gallery image ${index + 1}`}
//                           fill
//                           className="object-cover transition-transform duration-300 group-hover:scale-110"
//                         />
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               </>
//             ) : (
//               <div className="space-y-8">
//                 {/* Reviews Summary */}
//                 <div className="bg-white p-8 rounded-2xl shadow-sm">
//                   <div className="flex items-center justify-between mb-8">
//                     <div>
//                       <h3 className="text-2xl font-semibold text-gray-900">Guest Reviews</h3>
//                       <p className="text-gray-600 mt-1">Based on {reviews.length} reviews</p>
//                     </div>
//                     <div className="text-right">
//                       <div className="text-4xl font-bold text-[#327d81]">4.5</div>
//                       <div className="flex items-center gap-1">
//                         {[1, 2, 3, 4, 5].map((star) => (
//                           <svg
//                             key={star}
//                             className="w-5 h-5 text-yellow-400"
//                             fill="currentColor"
//                             viewBox="0 0 20 20"
//                           >
//                             <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
//                           </svg>
//                         ))}
//                       </div>
//                     </div>
//                   </div>
//                 </div>

//                 {/* Individual Reviews */}
//                 <div className="space-y-6">
//                   {reviews.map((review) => (
//                     <div key={review.id} className="bg-white p-8 rounded-2xl shadow-sm">
//                       <div className="flex items-start justify-between mb-4">
//                         <div className="flex items-center gap-4">
//                           <div className="relative h-12 w-12 rounded-full overflow-hidden">
//                             <Image
//                               src={review.avatar}
//                               alt={review.name}
//                               fill
//                               className="object-cover"
//                             />
//                           </div>
//                           <div>
//                             <h4 className="font-semibold text-gray-900">{review.name}</h4>
//                             <p className="text-gray-500 text-sm">{new Date(review.date).toLocaleDateString()}</p>
//                           </div>
//                         </div>
//                         <div className="flex items-center gap-1">
//                           {[...Array(5)].map((_, i) => (
//                             <svg
//                               key={i}
//                               className={`w-5 h-5 ${i < review.rating ? 'text-yellow-400' : 'text-gray-300'}`}
//                               fill="currentColor"
//                               viewBox="0 0 20 20"
//                             >
//                               <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
//                             </svg>
//                           ))}
//                         </div>
//                       </div>
//                       <p className="text-gray-600">{review.comment}</p>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}
//           </div>

//           {/* Right Column - Booking Card */}
//           <div className="lg:col-span-1">
//             <div className="sticky top-8">
//               <div className="bg-white rounded-2xl shadow-lg p-8">
//                 <h3 className="text-2xl font-bold text-gray-900 mb-6">Book this experience</h3>
                
//                 {/* Package Selection - Only show if packages exist */}
//                 {experience.packages && experience.packages.length > 0 && (
//                   <div className="mb-6">
//                     <label className="block text-sm font-medium text-gray-700 mb-2">
//                       Select Package
//                     </label>
//                     <div className="relative">
//                       <select
//                         value={selectedPackage}
//                         onChange={(e) => setSelectedPackage(e.target.value)}
//                         className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-[#327d81] appearance-none bg-white"
//                       >
//                         {experience.packages.map((pkg) => (
//                           <option key={pkg.id} value={pkg.id}>
//                             {pkg.name} - ${pkg.price} ({pkg.duration})
//                           </option>
//                         ))}
//                       </select>
//                       <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
//                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//                         </svg>
//                       </div>
//                     </div>
                    
//                     {/* Selected Package Details */}
//                     {selectedPackage && (
//                       <div className="mt-4 p-4 bg-gray-50 rounded-lg">
//                         <div className="flex justify-between items-start mb-2">
//                           <div>
//                             <h4 className="font-semibold text-gray-900">
//                               {experience.packages.find(p => p.id === selectedPackage)?.name}
//                             </h4>
//                             <p className="text-sm text-gray-500">
//                               {experience.packages.find(p => p.id === selectedPackage)?.duration} • 
//                               Max {experience.packages.find(p => p.id === selectedPackage)?.maxGroupSize} people
//                             </p>
//                           </div>
//                           <div className="text-right">
//                             <div className="text-lg font-bold text-[#327d81]">
//                               ${experience.packages.find(p => p.id === selectedPackage)?.price}
//                             </div>
//                             <div className="text-sm text-gray-500">per person</div>
//                           </div>
//                         </div>
//                         <div className="flex flex-wrap gap-2 mt-2">
//                           {experience.packages.find(p => p.id === selectedPackage)?.highlights.map((highlight, index) => (
//                             <span
//                               key={index}
//                               className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#327d81]/10 text-[#327d81]"
//                             >
//                               {highlight}
//                             </span>
//                           ))}
//                         </div>
//                       </div>
//                     )}
//                   </div>
//                 )}

//                 {/* Experience Details - Show when no packages */}
//                 {(!experience.packages || experience.packages.length === 0) && (
//                   <div className="mb-6">
//                     <div className="flex justify-between items-center mb-4">
//                       <div>
//                         <h4 className="font-semibold text-gray-900">Standard Experience</h4>
//                         {/* <p className="text-sm text-gray-500">{experience.duration} • Max {experience.maxGroupSize} people</p> */}
//                       </div>
//                       <div className="text-right">
//                         <div className="text-lg font-bold text-[#327d81]">${experience.price}</div>
//                         <div className="text-sm text-gray-500">per person</div>
//                       </div>
//                     </div>
//                     <div className="space-y-2">
//                       {experience.includes?.map((item, index) => (
//                         <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
//                           <svg className="w-4 h-4 text-[#327d81] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
//                           </svg>
//                           <span>{item}</span>
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 )}

//                 {/* Date Selection */}
//                 <div className="mb-6">
//                   <label className="block text-sm font-medium text-gray-700 mb-2">
//                     Select Date
//                   </label>
//                   <input
//                     type="date"
//                     value={selectedDate}
//                     onChange={(e) => setSelectedDate(e.target.value)}
//                     className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-[#327d81]"
//                     min={new Date().toISOString().split('T')[0]}
//                   />
//                 </div>

//                 {/* Guest Selection */}
//                 <div className="mb-6">
//                   <label className="block text-sm font-medium text-gray-700 mb-2">
//                     Number of Guests
//                   </label>
//                   <div className="flex items-center gap-4">
//                     <button
//                       onClick={() => setNumGuests(Math.max(1, numGuests - 1))}
//                       className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-50"
//                     >
//                       -
//                     </button>
//                     <span className="text-lg font-medium">{numGuests}</span>
//                     <button
//                       onClick={() => setNumGuests(numGuests + 1)}
//                       className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-50"
//                     >
//                       +
//                     </button>
//                   </div>
//                 </div>

//                 {/* Total Price */}
//                 <div className="flex justify-between items-center">
//                   <span className="text-gray-600">Total Price</span>
//                   <span className="text-2xl font-bold text-[#327d81]">
//                     {(() => {
//                       const selected = experience.packages?.find(p => p.id === selectedPackage);
//                       const unitPrice = selected?.price ?? (parseFloat(experience.price) || 0);
//                       return `$${unitPrice * numGuests}`;
//                     })()}
//                   </span>
//                 </div>

//                 {/* Book Button */}
//                 <button
//                   onClick={() => setShowBookingModal(true)}
//                   className="w-full bg-[#327d81] text-white py-4 rounded-xl text-lg font-medium hover:bg-[#2a6a6d] transition-colors"
//                 >
//                   Book Now
//                 </button>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Booking Card */}
//       <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 md:hidden">
//         <button 
//           onClick={() => setShowBookingModal(true)}
//           className="w-full bg-[#327d81] text-white py-3 rounded-lg font-medium hover:bg-[#2a6a6d] transition-colors"
//         >
//           Book Now
//         </button>
//       </div>

//       {/* Booking Modal */}
//       {showBookingModal && (
//         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
//           <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
//             <div className="p-8">
//               <div className="flex justify-between items-center mb-6">
//                 <h2 className="text-2xl font-bold text-gray-900">Complete Your Booking</h2>
//                 <button
//                   onClick={() => setShowBookingModal(false)}
//                   className="text-gray-500 hover:text-gray-700"
//                 >
//                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
//                   </svg>
//                 </button>
//               </div>

//               {/* Package Selection - Only show if packages exist */}
//               {experience.packages && experience.packages.length > 0 && (
//                 <div className="mb-6">
//                   <label className="block text-sm font-medium text-gray-700 mb-2">
//                     Select Package
//                   </label>
//                   <div className="relative">
//                     <select
//                       value={selectedPackage}
//                       onChange={(e) => setSelectedPackage(e.target.value)}
//                       className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-[#327d81] appearance-none bg-white"
//                     >
//                       {experience.packages.map((pkg) => (
//                         <option key={pkg.id} value={pkg.id}>
//                           {pkg.name} - ${pkg.price} ({pkg.duration})
//                         </option>
//                       ))}
//                     </select>
//                     <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
//                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//                       </svg>
//                     </div>
//                   </div>
                  
//                   {/* Selected Package Details */}
//                   {selectedPackage && (
//                     <div className="mt-4 p-4 bg-gray-50 rounded-lg">
//                       <div className="flex justify-between items-start mb-2">
//                         <div>
//                           <h4 className="font-semibold text-gray-900">
//                             {experience.packages.find(p => p.id === selectedPackage)?.name}
//                           </h4>
//                           <p className="text-sm text-gray-500">
//                             {experience.packages.find(p => p.id === selectedPackage)?.duration} • 
//                             Max {experience.packages.find(p => p.id === selectedPackage)?.maxGroupSize} people
//                           </p>
//                         </div>
//                         <div className="text-right">
//                           <div className="text-lg font-bold text-[#327d81]">
//                             ${experience.packages.find(p => p.id === selectedPackage)?.price}
//                           </div>
//                           <div className="text-sm text-gray-500">per person</div>
//                         </div>
//                       </div>
//                       <div className="flex flex-wrap gap-2 mt-2">
//                         {experience.packages.find(p => p.id === selectedPackage)?.highlights.map((highlight, index) => (
//                           <span
//                             key={index}
//                             className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#327d81]/10 text-[#327d81]"
//                           >
//                             {highlight}
//                           </span>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               )}

//               {/* Experience Details - Show when no packages */}
//               {(!experience.packages || experience.packages.length === 0) && (
//                 <div className="mb-6">
//                   <div className="flex justify-between items-center mb-4">
//                     <div>
//                       <h4 className="font-semibold text-gray-900">Standard Experience</h4>
//                       {/* <p className="text-sm text-gray-500">{experience.duration} • Max {experience.maxGroupSize} people</p> */}
//                     </div>
//                     <div className="text-right">
//                       <div className="text-lg font-bold text-[#327d81]">${experience.price}</div>
//                       <div className="text-sm text-gray-500">per person</div>
//                     </div>
//                   </div>
//                   <div className="space-y-2">
//                     {experience.includes?.map((item, index) => (
//                       <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
//                         <svg className="w-4 h-4 text-[#327d81] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
//                         </svg>
//                         <span>{item}</span>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               )}

//               {/* Date Selection */}
//               <div className="mb-6">
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Select Date
//                 </label>
//                 <input
//                   type="date"
//                   value={selectedDate}
//                   onChange={(e) => setSelectedDate(e.target.value)}
//                   className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#327d81] focus:border-[#327d81]"
//                   min={new Date().toISOString().split('T')[0]}
//                 />
//               </div>

//               {/* Guest Selection */}
//               <div className="mb-6">
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Number of Guests
//                 </label>
//                 <div className="flex items-center gap-4">
//                   <button
//                     onClick={() => setNumGuests(Math.max(1, numGuests - 1))}
//                     className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-50"
//                   >
//                     -
//                   </button>
//                   <span className="text-lg font-medium">{numGuests}</span>
//                   <button
//                     onClick={() => setNumGuests(numGuests + 1)}
//                     className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-50"
//                   >
//                     +
//                   </button>
//                 </div>
//               </div>

//               {/* Total Price */}
//               <div className="border-t border-gray-200 pt-4 mb-6">
//                 <div className="flex justify-between items-center">
//                   <span className="text-gray-600">Total Price</span>
//                   <span className="text-2xl font-bold text-[#327d81]">
//                     {(() => {
//                       const selected = experience.packages?.find(p => p.id === selectedPackage);
//                       const unitPrice = selected?.price ?? (parseFloat(experience.price) || 0);
//                       return `$${unitPrice * numGuests}`;
//                     })()}
//                   </span>
//                 </div>
//               </div>

//               {/* Book Button */}
//               <button
//                 onClick={() => {
//                   // Handle booking logic here
//                   setShowBookingModal(false);
//                 }}
//                 className="w-full bg-[#327d81] text-white py-4 rounded-xl text-lg font-medium hover:bg-[#2a6a6d] transition-colors"
//               >
//                 Confirm Booking
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       <Footer />
//     </div>
//   );
// } 

import React, { useState } from "react";

const experience = {
  id: 1,
  title: "Authentic Sushi Making Class",
  location: "Tokyo, Japan",
  rating: 4.9,
  reviews: 124,
  description:
    "Learn the art of sushi making from a master chef in the heart of Tokyo. This hands-on experience will teach you traditional techniques passed down through generations, from selecting the freshest ingredients to perfecting your knife skills and rice preparation.",
  details:
    "Immerse yourself in the ancient art of sushi making with our comprehensive workshop led by Chef Takeshi, a third-generation sushi master. Located in a traditional sushi-ya in Tokyo’s historic district, this experience offers an authentic glimpse into Japanese culinary culture.",
  host: {
    name: "Chef Takeshi Yamamoto",
    avatar: "https://via.placeholder.com/50",
    experience: "3rd Generation Sushi Chef",
  },
  packages: [
    { name: "Basic Sushi Class", duration: "2 hours", price: 120 },
    { name: "Master Class Experience", duration: "3 hours", price: 220 },
  ],
  times: ["10:00 AM", "1:00 PM", "4:00 PM"],
  reviewsList: [
    {
      name: "Sarah Johnson",
      avatar: "https://via.placeholder.com/40",
      rating: 5,
      comment:
        "Absolutely incredible experience! Chef Takeshi was patient and knowledgeable. I learned so much and the sushi we made was restaurant quality.",
      date: "2 weeks ago",
    },
    {
      name: "Michael Chen",
      avatar: "https://via.placeholder.com/40",
      rating: 5,
      comment:
        "This was the highlight of our Tokyo trip. The traditional setting and authentic techniques made it truly special. Highly recommend!",
      date: "1 month ago",
    },
    {
      name: "Emma Wilson",
      avatar: "https://via.placeholder.com/40",
      rating: 4,
      comment:
        "Great experience overall. The class was well structured and the food was delicious. Would love to come back for the master class!",
      date: "2 months ago",
    },
  ],
};

export default function ExperienceDetailPage() {
  const [selectedPackage, setSelectedPackage] = useState(experience.packages[0]);
  const [selectedTime, setSelectedTime] = useState(experience.times[0]);
  const [participants, setParticipants] = useState(1);

  const totalPrice = selectedPackage.price * participants;

  return (
    <div className="bg-white px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Content */}
        <div className="lg:col-span-2">
          {/* Image */}
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRn2utJS2B4Dz86lgkjbX4cj718jGneN50-leEDPvhTbQhMJwohKp0LI6KO5iSM4aUQShA&usqp=CAU"
            alt={experience.title}
            className="w-full rounded-lg mb-4"
          />

          {/* Title & Location */}
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">
            {experience.title}
          </h1>
          <p className="text-sm text-gray-500 mb-4">
            ⭐ {experience.rating} ({experience.reviews} reviews) · {experience.location}
          </p>

          {/* Description */}
          <p className="text-gray-700 text-sm sm:text-base mb-4">
            {experience.description}
          </p>
          <p className="text-gray-700 text-sm sm:text-base mb-6">
            {experience.details}
          </p>

          {/* Host */}
          <div className="flex items-center gap-3 mb-8">
            <img
              src={experience.host.avatar}
              alt={experience.host.name}
              className="w-12 h-12 rounded-full"
            />
            <div>
              <p className="font-medium text-gray-800">{experience.host.name}</p>
              <p className="text-sm text-gray-500">{experience.host.experience}</p>
            </div>
          </div>

          {/* Reviews */}
          <h2 className="text-xl font-semibold mb-3">Reviews</h2>
          <div className="space-y-4">
            {experience.reviewsList.map((review, idx) => (
              <div key={idx} className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <img
                    src={review.avatar}
                    alt={review.name}
                    className="w-8 h-8 rounded-full"
                  />
                  <div>
                    <p className="font-medium text-gray-800 text-sm">
                      {review.name}
                    </p>
                    <p className="text-xs text-gray-500">{review.date}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-700 mb-1">{'⭐'.repeat(review.rating)}</p>
                <p className="text-gray-600 text-sm">{review.comment}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="border rounded-lg p-4 shadow-md sticky top-4">
          <h3 className="text-lg font-medium mb-3">Book This Experience</h3>

          {/* Packages */}
          <div className="mb-4">
            <p className="text-sm font-medium mb-2">Choose Package</p>
            {experience.packages.map((pkg, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedPackage(pkg)}
                className={`w-full border rounded p-2 mb-1 text-sm flex justify-between items-center ${
                  selectedPackage.name === pkg.name
                    ? "border-teal-500 bg-teal-50"
                    : "border-gray-300"
                }`}
              >
                <span>{pkg.name} ({pkg.duration})</span>
                <span className="font-medium">${pkg.price}</span>
              </button>
            ))}
          </div>

          {/* Select Time */}
          <div className="mb-4">
            <p className="text-sm font-medium mb-2">Select Time</p>
            <div className="flex flex-wrap gap-2">
              {experience.times.map((time, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedTime(time)}
                  className={`px-3 py-1 rounded border text-sm ${
                    selectedTime === time
                      ? "border-teal-500 bg-teal-50"
                      : "border-gray-300"
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
          </div>

          {/* Participants */}
          <div className="mb-4">
            <p className="text-sm font-medium mb-2">Participants</p>
            <input
              type="number"
              min={1}
              value={participants}
              onChange={(e) => setParticipants(parseInt(e.target.value) || 1)}
              className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
            />
          </div>

          {/* Total */}
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm">Total</p>
            <p className="font-semibold text-lg">${totalPrice}</p>
          </div>

          <button className="w-full bg-teal-500 text-white py-2 rounded hover:bg-teal-600 text-sm">
            Book Now
          </button>

          {/* What's Included */}
          <div className="mt-5">
            <p className="text-sm font-medium mb-1">What's Included</p>
            <ul className="text-xs text-gray-600 list-disc pl-5">
              <li>Ingredients & materials</li>
              <li>Expert instruction</li>
              <li>Certificate of completion</li>
            </ul>
          </div>
          <div className="mt-3">
            <p className="text-sm font-medium mb-1">What's Not Included</p>
            <ul className="text-xs text-gray-600 list-disc pl-5">
              <li>Transportation</li>
              <li>Alcoholic drinks</li>
              <li>Gratuity</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
