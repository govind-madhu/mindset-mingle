'use client';
import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";
import Location from "../../../assets/icons/location.png"
import Image from "next/image";
import img1 from "../../../../public/images/Rectangle 1.png";
import img2 from "../../../../public/images/Rectangle 1 (1).png";
import img3 from "../../../../public/images/Rectangle 1 (2).png";
import img4 from "../../../../public/images/Rectangle 1 (1).png";
import img5 from "../../../../public/images/Rectangle 1 (2).png";
import { FaCalendarAlt, FaUserFriends, FaChevronDown, FaRegClock } from "react-icons/fa";

// Helper for INR formatting
function formatINR(amount) {
  if (amount === undefined || amount === null) return "";
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

export default function ExperienceDetailPage() {
  const { id } = useParams();
  const [experience, setExperience] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const galleryRef = useRef(null);
  // UI states
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [participants, setParticipants] = useState(1);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Dummy packages data (fallback if no packages in experience)
  const dummyPackages = [
    {
      id: 1,
      name: "Kayaking (Mangrove Trip)",
      duration: "13 hours",
      pricePerPerson: 699,
      description: "Starting 3:00 PM",
      startTime: "Starting 3:00 PM",
      distance: "9 KM of Kayaking",
      paddlingTime: "3.5 Hours of Paddling",
      expenses: [
        "Any Personal Expenses",
        "Any Transportation Expenses",
        "Any Food Expenses"
      ],
      inclusions: ["Professional Guide", "Safety Equipment", "Basic Insurance"],
      exclusions: ["Personal Expenses", "Transportation", "Food & Beverages"]
    },
    {
      id: 2,
      name: "Kayaking (Mangrove Trip)",
      duration: "13 hours",
      pricePerPerson: 699,
      description: "Starting 3:00 PM",
      startTime: "Starting 3:00 PM",
      distance: "9 KM of Kayaking",
      paddlingTime: "3.5 Hours of Paddling",
      expenses: [
        "Any Personal Expenses",
        "Any Transportation Expenses",
        "Any Food Expenses"
      ],
      inclusions: ["Professional Guide", "Safety Equipment", "Basic Insurance"],
      exclusions: ["Personal Expenses", "Transportation", "Food & Beverages"]
    },
    {
      id: 3,
      name: "Kayaking (Mangrove Trip)",
      duration: "13 hours",
      pricePerPerson: 699,
      description: "Starting 3:00 PM",
      startTime: "Starting 3:00 PM",
      distance: "9 KM of Kayaking",
      paddlingTime: "3.5 Hours of Paddling",
      expenses: [
        "Any Personal Expenses",
        "Any Transportation Expenses",
        "Any Food Expenses"
      ],
      inclusions: ["Professional Guide", "Safety Equipment", "Basic Insurance"],
      exclusions: ["Personal Expenses", "Transportation", "Food & Beverages"]
    }
  ];
  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;

    const handleScroll = () => {
      const galleryRect = gallery.getBoundingClientRect();
      const galleryCenter = galleryRect.left + galleryRect.width / 2;

      const children = Array.from(gallery.children);
      let closestIndex = 0;
      let minDistance = Infinity;

      children.forEach((child, index) => {
        const childRect = child.getBoundingClientRect();
        const childCenter = childRect.left + childRect.width / 2;

        const distance = Math.abs(galleryCenter - childCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = index;
        }
      });

      setActiveIndex(closestIndex);
    };

    gallery.addEventListener("scroll", handleScroll);
    handleScroll(); // run initially

    return () => gallery.removeEventListener("scroll", handleScroll);
  }, []);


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
console.log(experience,"experience");

  // Set default package on experience load
  useEffect(() => {
    if (experience) {
      // Use experience packages if available, otherwise use dummy packages
      const packages = experience.packages?.length > 0 ? experience.packages : dummyPackages;
      setSelectedPackage(packages[0]);
    }
  }, [experience]);

  // Get packages array (from experience or fallback to dummy)
  const packages = experience?.packages?.length > 0 ? experience.packages : dummyPackages;

  // Calculate total price based on selected package
  const totalPrice = selectedPackage ? selectedPackage.pricePerPerson * participants : 0;

  // Always render Navigation
  return (
    <>
      <div className="relative z-50"><Navigation />
      </div>
      {loading ? (
        <div className="h-[80vh] flex items-center justify-center">Loading...</div>
      ) : !experience ? (
        <div className="h-[80vh] flex items-center justify-center">Experience not found.</div>
      ) : (
        <main className="px-2 py-4 sm:px-3 sm:py-25 max-w-7xl mx-auto pt-20 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Left: Images and Details */}
            <div className="lg:col-span-2">
              {/* Image Gallery */}
              <div className="relative mb-6">
                {/* Left scroll button */}
                <button
                  type="button"
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 rounded-full shadow p-1.5 hidden sm:flex"
                  style={{ pointerEvents: 'auto' }}
                  onClick={() => {
                    const container = document.getElementById('image-gallery-scroll');
                    if (container) container.scrollBy({ left: -260, behavior: 'smooth' });
                  }}
                  aria-label="Scroll left"
                >
                  <svg width="24" height="24" fill="none" stroke="#327d81" strokeWidth="2" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" /></svg>
                </button>
<div
  id="image-gallery-scroll"
  ref={galleryRef}
  className={`flex gap-4 overflow-x-auto hide-scrollbar scroll-smooth px-2 ${
    (experience.images?.length ?? 0) <= 1 ? "justify-center" : ""
  }`}
>
  {(experience.images?.length ? experience.images : [experience.imageUrl])
    .map((img, idx) => (
      <img
        key={idx}
        src={img || "https://via.placeholder.com/400x300"}
        alt={experience.title}
        className={`rounded-2xl object-cover h-56 sm:h-64 transition-all duration-300 ${
          activeIndex === idx
            ? "w-[20rem] sm:w-[28rem] scale-105 shadow-lg"
            : "w-48 sm:w-64 opacity-70"
        }`}
      />
    ))}
</div>


                {/* Right scroll button */}
                <button
                  type="button"
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 rounded-full shadow p-1.5 hidden sm:flex"
                  style={{ pointerEvents: 'auto' }}
                  onClick={() => {
                    const container = document.getElementById('image-gallery-scroll');
                    if (container) container.scrollBy({ left: 260, behavior: 'smooth' });
                  }}
                  aria-label="Scroll right"
                >
                  <svg width="24" height="24" fill="none" stroke="#327d81" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
                </button>
                {/* Hide scrollbar style */}
                <style jsx>{`
                  .hide-scrollbar::-webkit-scrollbar { display: none; }
                  .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                `}</style>
              </div>
              {/* Location, Title, Rating, Duration */}
              <div className="flex items-center gap-2 text-sm text-black font-bold mb-1">
                {/* Location + text inline */}
                <span className="flex items-center gap-1 text-[#327D81]">
                  <Image src={Location} alt="Location" width={16} height={16} />
                  {experience.locationName || experience.location?.name || "Location"}
                </span>
              </div>

              <h3 className="text-lg sm:text-2xl text-black font-semibold mb-2">{experience.title}</h3>
              <div className="flex items-center gap-2 mb-4 text-black text-sm font-semibold">
                <span>⭐ {experience.avgRating?.toFixed(1) || "0.0"}</span>
                <span>({experience.reviewCount || 0} reviews)</span>

                {/* Duration with clock icon */}
                <span className="flex items-center gap-1">
                  <FaRegClock className="text-black" />
                  {experience.duration || selectedPackage?.duration || ""}
                </span>
              </div>


              {/* About This */}
              <h2 className="font-semibold text-black text-lg mb-1">About Experience</h2>
              <p className="text-black mb-4">{experience.description}</p>

              {/* Tour Highlights */}
              {(selectedPackage?.highlights?.length > 0 || experience.highlights?.length > 0) && (
                <>
                  <h3 className="font-semibold text-black text-base mb-1">Tour Highlights</h3>
                  <ul className="list-disc pl-5 text-black mb-4 text-sm">
                    {(selectedPackage?.highlights && selectedPackage.highlights.length > 0
                      ? selectedPackage.highlights
                      : experience.highlights || []
                    ).map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </>
              )}

              {/* Packages Section */}
              <h3 className="font-semibold text-black text-base mb-2">Packages</h3>
              <div className="space-y-4 mb-6">
                {packages.map((pkg) => {
                  const isSelected = selectedPackage?.id === pkg.id;
                  return (
          <div
  key={pkg.id}
  className={`border-2 rounded-xl cursor-pointer transition-all w-full ${
    isSelected
      ? "border-[#327D81] bg-[#EDFBFB] shadow-sm"
      : "border-[#327D81] bg-white hover:border-[#0eb6bd]"
  }`}
  onClick={() => setSelectedPackage(pkg)}
>
  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 gap-2">
    <div className="flex items-center gap-2">
      {/* Radio button */}
      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
        isSelected ? "border-[#0eb6bd]" : "border-[#b2e0ea]"
      }`}>
        {isSelected && <div className="w-2.5 h-2.5 bg-[#0eb6bd] rounded-full"></div>}
      </div>
      <span className="font-semibold text-base sm:text-lg text-black">{pkg.name}</span>
      <span className="ml-2 px-2 py-0.5 rounded-full bg-white border border-[#13294B] text-[#13294B] text-xs sm:text-sm font-semibold">
        {pkg.duration}
      </span>
    </div>
    <div className="text-[#327D81] font-bold text-base sm:text-lg text-right">
      {formatINR(pkg.pricePerPerson)}
      <span className="text-xs font-medium">/Person</span>
    </div>
  </div>
</div>

                  );
                })}
              </div>
          {/* What's Included / Not Included */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-[#e6f7f7] p-4 rounded-xl">
                  <h4 className="font-semibold mb-2 text-black text-sm">What's Included</h4>
                  <ul className="text-xs text-gray-700 space-y-1">
                    {(selectedPackage?.inclusions || experience.includes || []).map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#fff0f0] p-4 rounded-xl">
                  <h4 className="font-semibold mb-2 text-black text-sm">Not Included</h4>
                  <ul className="text-xs text-gray-700 space-y-1">
                    {/* Use notIncluded from selected package */}
                    {selectedPackage?.notIncluded?.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}

                    {/* If no package selected or no notIncluded in package, fallback to experience notIncluded */}
                    {(!selectedPackage?.notIncluded?.length && experience.notIncluded?.length > 0) &&
                      experience.notIncluded.map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))
                    }

                    {/* If no data at all, show a default message */}
                    {(!selectedPackage?.notIncluded?.length && !experience.notIncluded?.length) && (
                      <li className="text-gray-400 italic">No exclusions specified</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
                    
            {/* Right: Booking Sidebar */}
           <div className="border rounded-2xl p-4 sm:p-6 shadow-md bg-white w-full lg:w-[350px] lg:sticky lg:top-24">
              {/* Price Section */}
              <div className="mb-4">
                <div className=" text-sm font-semibold">Price Starting From</div>
                <div className="flex items-end gap-2">
                  <span className="text-2xl font-bold text-gray-400 line-through">{formatINR(experience.price)}</span>
                  <span className="text-3xl font-bold text-[#327d81]">{formatINR(selectedPackage?.pricePerPerson || experience.price)}</span>
                  <span className="text-gray-500 text-xl">/Person</span>
                </div>
              </div>
              <hr className="my-4" />

              {/* Booking Details Title */}
              <div className="font-bold text-lg mb-4">Booking Details</div>

              {/* Package Dropdown Styled */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Package Type</label>
                <div className="relative">
                  {/* Dropdown trigger */}
                  <button
                    type="button"
                    className="w-full border-2 border-[#327D81] rounded-xl px-3 py-3 bg-[#EDFBFB] text-[#327d81] focus:outline-none text-left"
                    onClick={() => setIsDropdownOpen((open) => !open)}
                  >
                    {/* First row: name + price */}
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        {selectedPackage
                          ? `${selectedPackage.name}${selectedPackage.duration ? ` (${selectedPackage.duration})` : ""}`
                          : "Select a package"}
                      </span>

                      <span className="flex items-center gap-1 font-bold text-[#327d81] text-base">
                        {selectedPackage ? formatINR(selectedPackage.pricePerPerson) : ""}
                        <span className="text-xs font-normal text-gray-500">/Person</span>
                        <FaChevronDown
                          className={`ml-1 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
                        />
                      </span>
                    </div>

                    {/* Second row: description */}
                    {selectedPackage?.description && (
                      <div className="text-xs text-black mt-2 font-normal">
                        {selectedPackage.description}
                      </div>
                    )}
                  </button>

                  {/* Dropdown menu */}
                  {isDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-2 z-10 bg-white border border-[#b2e0ea] rounded-lg shadow-lg max-h-60 overflow-auto hide-scrollbar">
                      {packages.map(pkg => (
                        <div
                          key={pkg.id}
                          className={`px-4 py-3 cursor-pointer hover:bg-[#e6f7f7] ${selectedPackage?.id === pkg.id ? "bg-[#f0fafd] font-bold" : ""}`}
                          onClick={() => {
                            setSelectedPackage(pkg);
                            setIsDropdownOpen(false);
                          }}
                        >
                          {/* First row: title + price */}
                          <div className="flex items-center justify-between">
                            <span className="text-[#327D81]  font-semibold">
                              {pkg.name}
                              {pkg.duration ? ` (${pkg.duration})` : ""}
                            </span>
                            <span className="text-[#327D81]  font-semibold">
                              {formatINR(pkg.pricePerPerson)}
                              <span className="text-xs font-normal text-gray-500 ml-1">/Person</span>
                            </span>
                          </div>

                          {/* Second row: description */}
                          {pkg.description && (
                            <div className="text-xs text-black mt-1 font-normal">
                              {pkg.description}
                            </div>
                          )}
                        </div>
                      ))}
                      {/* Hide scrollbar style */}
                      <style jsx>{`
                      .hide-scrollbar::-webkit-scrollbar { display: none; }
                      .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    `}</style>
                    </div>
                  )}

                </div>
              </div>

              {/* Date and Travelers */}
              <div className="flex gap-2 mb-4">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="dd/mm/yyyy"
                    className="w-full border rounded px-3 py-2 pl-9 text-sm"
                    disabled
                  />
                  <FaCalendarAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
                <div className="flex-1 relative">
                  <input
                    type="number"
                    min={1}
                    max={selectedPackage?.maxParticipants || experience.maxParticipants}
                    value={participants}
                    onChange={e => setParticipants(Math.max(1, Math.min(selectedPackage?.maxParticipants || experience.maxParticipants, Number(e.target.value))))}
                    className="w-full border rounded px-3 py-2 pl-9 text-sm"
                  />
                  <FaUserFriends className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="mb-2 flex justify-between text-sm">
                <span>
                  {selectedPackage ? `${formatINR(selectedPackage.pricePerPerson)} x ${participants} Guests` : ""}
                </span>
                <span className="font-semibold">{formatINR(totalPrice)}</span>
              </div>
              <div className="mb-2 flex justify-between text-sm">
                <span>Booking Service fee</span>
                <span className="font-semibold">{formatINR(0)}</span>
              </div>
              <hr className="my-2" />
              <div className="mb-4 flex justify-between font-bold text-base">
                <span>Total</span>
                <span>{formatINR(totalPrice)}</span>
              </div>

              {/* Book Now Button */}
              <button
                className="w-full bg-[#13294B] text-white py-3 rounded-full font-semibold hover:bg-[#327d81] transition mb-2"
                disabled={!selectedPackage}
              >
                Book Now
              </button>
              <div className="text-xs text-gray-400 text-center mt-auto">
                Free cancellation up to 24 hours before the tour
              </div>
            </div>
          </div>
        </main>
      )}
    </>
  );
}
