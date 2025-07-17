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
            src="https://via.placeholder.com/800x400"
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
