'use client';
import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";

export default function ExperienceDetailPage() {
  const { id } = useParams();
  const [experience, setExperience] = useState(null);
  const [loading, setLoading] = useState(true);

  // These states depend on experience, so initialize as null
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [participants, setParticipants] = useState(1);

  // Fetch experience details
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/experiences/${id}`)
      .then(res => res.json())
      .then(data => {
        setExperience(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // When experience loads, set default package and time
  useEffect(() => {
    if (experience) {
      setSelectedPackage(experience.packages?.[0] || null);
      const times = experience.availability?.map(a => `${a.day} ${a.startTime}-${a.endTime}`) || [];
      setSelectedTime(times[0] || null);
    }
  }, [experience]);

  // Always render Navigation
  return (
    <>
      <Navigation />
      {loading ? (
        <div className="bg-white px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto pt-20" style={{paddingBottom:"50%"}}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
            {/* Left Content Skeleton */}
            <div className="lg:col-span-2">
              <div className="w-full rounded-lg mb-4 h-64 sm:h-80 md:h-96 bg-gray-200" />
              <div className="h-8 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-4" />
              <div className="h-4 bg-gray-200 rounded w-full mb-2" />
              <div className="h-4 bg-gray-200 rounded w-5/6 mb-4" />
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-full bg-gray-200" />
                <div>
                  <div className="h-4 bg-gray-200 rounded w-24 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-16" />
                </div>
              </div>
              <div className="h-6 bg-gray-200 rounded w-1/4 mb-3" />
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-full" />
                <div className="h-4 bg-gray-200 rounded w-5/6" />
                <div className="h-4 bg-gray-200 rounded w-2/3" />
              </div>
            </div>
            {/* Right Sidebar Skeleton */}
            <div className="border rounded-lg p-4 shadow-md sticky top-4">
              <div className="h-6 bg-gray-200 rounded w-1/2 mb-3" />
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-6" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-1" />
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-6" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
              <div className="h-10 bg-gray-200 rounded w-full mb-6" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
            </div>
          </div>
        </div>
      ) : !experience ? (
        <div>Experience not found.</div>
      ) : (
        <div className="bg-white px-4 py-6 sm:px-6 lg:px-8 max-w-7xl mx-auto pt-20" style={{paddingBottom:"50%"}}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Content */}
            <div className="lg:col-span-2">
              {/* Image */}
              <img
                src={experience.imageUrl || "https://via.placeholder.com/800x400"}
                alt={experience.title}
                className="w-full rounded-lg mb-4 h-64 sm:h-80 md:h-96 object-cover"
                onError={(e) => {
                  e.target.src = "https://via.placeholder.com/800x400";
                }}
              />

              {/* Title & Location */}
              <h1 className="text-2xl sm:text-3xl font-semibold mb-2">
                {experience.title}
              </h1>
              <p className="text-sm text-gray-500 mb-4">
                ⭐ {experience.avgRating?.toFixed(1) || '0'} ({experience.reviewCount || 0} reviews) · {experience.locationName || `${experience.location?.name}, ${experience.country?.name}`}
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
                  src={experience.host?.profilePicture || "https://via.placeholder.com/48x48"}
                  alt={experience.host?.name || 'Host'}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <p className="font-medium text-gray-800">{experience.host?.name || 'Host TBD'}</p>
                  <p className="text-sm text-gray-500">{experience.host?.bio || 'Experience host'}</p>
                </div>
              </div>

              {/* Reviews */}
              <h2 className="text-xl font-semibold mb-3">Reviews ({experience.reviewCount || 0})</h2>
              {experience.reviews && experience.reviews.length > 0 ? (
                <div className="space-y-4">
                  {experience.reviews.map((review, idx) => (
                    <div key={review.id || idx} className="border rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <img
                          src={review.user?.profilePicture || "https://via.placeholder.com/32x32"}
                          alt={review.user?.name || 'User'}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-medium text-gray-800 text-sm">
                            {review.user?.name || 'Anonymous'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex text-yellow-400 mb-1">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={i < review.rating ? 'text-yellow-400' : 'text-gray-300'}>
                            ★
                          </span>
                        ))}
                      </div>
                      <p className="text-gray-600 text-sm">{review.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review this experience!</p>
              )}
            </div>

            {/* Right Sidebar */}
            <div className="border rounded-lg p-4 shadow-md sticky top-4">
              <h3 className="text-lg font-medium mb-3">Book This Experience</h3>

              {/* Price Display */}
              <div className="mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-gray-800">${experience.price}</span>
                  <span className="text-sm text-gray-500">per person</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {experience.maxParticipants} spots available
                </p>
              </div>

              {/* Duration */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 text-base mb-3">Duration</h3>
                <p className="text-sm text-gray-600">{experience.duration}</p>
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
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-semibold text-gray-800 text-base">Total</h3>
                <span className="font-bold text-xl text-gray-800">${(experience.price * participants).toFixed(2)}</span>
              </div>

              <button className="w-full bg-teal-500 text-white py-2 rounded hover:bg-teal-600 text-sm">
                Book Now
              </button>

              {/* What's Included */}
              {experience.includes && experience.includes.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-800 text-base mb-3">What's Included</h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    {experience.includes.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-teal-600 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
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
      )}
    </>

  );
}
