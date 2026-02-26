'use client';
import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";
import Location from "../../../assets/icons/location.png"
import Image from "next/image";
import { FaCalendarAlt, FaUserFriends, FaChevronDown, FaTimes } from "react-icons/fa";
import { Heart, MapPin, Star, CheckCircle2, X, Clock, Info, Check } from "lucide-react";
import Footer from "@/components/Footer";
import BookingBtn from "@/components/BookingBtn";
import { motion, AnimatePresence } from "framer-motion";

// Skeleton Loading Component
const ExperienceDetailSkeleton = () => {
  return (
    <main className="px-2 py-4 sm:px-6 sm:py-8 pt-20 relative z-10 w-full max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-8 mb-8">
        <div className="flex-1 lg:max-w-[calc(100%-380px)]">
          <div className="relative mb-6 pt-[4rem]">
            <div className="flex gap-4 overflow-x-auto px-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl bg-gray-200 animate-pulse h-56 sm:h-64 w-48 sm:w-64 flex-shrink-0" />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-4 h-4 bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
          </div>
          <div className="h-8 w-3/4 bg-gray-200 animate-pulse rounded mb-2"></div>
          <div className="h-6 w-40 bg-gray-200 animate-pulse rounded mb-1"></div>
          <div className="space-y-2 mb-4">
            <div className="h-4 w-full bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-5/6 bg-gray-200 animate-pulse rounded"></div>
            <div className="h-4 w-4/5 bg-gray-200 animate-pulse rounded"></div>
          </div>
          <div className="h-6 w-32 bg-gray-200 animate-pulse rounded mb-1"></div>
          <div className="space-y-2 mb-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-4 w-3/4 bg-gray-200 animate-pulse rounded"></div>
            ))}
          </div>
          <div className="h-6 w-24 bg-gray-200 animate-pulse rounded mb-2"></div>
          <div className="space-y-4 mb-6">
            {[1, 2].map((i) => (
              <div key={i} className="border-2 border-gray-200 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <div className="h-6 w-40 bg-gray-200 animate-pulse rounded"></div>
                  <div className="h-6 w-20 bg-gray-200 animate-pulse rounded"></div>
                </div>
                <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-gray-100 p-4 rounded-xl">
              <div className="h-5 w-32 bg-gray-200 animate-pulse rounded mb-2"></div>
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-3 w-3/4 bg-gray-200 animate-pulse rounded"></div>
                ))}
              </div>
            </div>
            <div className="bg-gray-100 p-4 rounded-xl">
              <div className="h-5 w-28 bg-gray-200 animate-pulse rounded mb-2"></div>
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-3 w-3/4 bg-gray-200 animate-pulse rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="w-full lg:w-[350px] lg:flex-shrink-0">
          <div className="hidden lg:block border rounded-2xl p-6 shadow-md bg-white sticky top-24 h-fit">
            <div className="mb-4">
              <div className="h-4 w-32 bg-gray-200 animate-pulse rounded mb-2"></div>
              <div className="flex items-end gap-2">
                <div className="h-8 w-20 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-10 w-24 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-6 w-16 bg-gray-200 animate-pulse rounded"></div>
              </div>
            </div>
            <div className="h-px bg-gray-200 my-4"></div>
            <div className="h-6 w-32 bg-gray-200 animate-pulse rounded mb-4"></div>
            <div className="mb-4">
              <div className="h-4 w-24 bg-gray-200 animate-pulse rounded mb-1"></div>
              <div className="w-full h-12 bg-gray-200 animate-pulse rounded-xl"></div>
            </div>
            <div className="flex gap-2 mb-4">
              <div className="flex-1 h-10 bg-gray-200 animate-pulse rounded"></div>
              <div className="flex-1 h-10 bg-gray-200 animate-pulse rounded"></div>
            </div>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-4 w-16 bg-gray-200 animate-pulse rounded"></div>
              </div>
              <div className="flex justify-between">
                <div className="h-4 w-24 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-4 w-8 bg-gray-200 animate-pulse rounded"></div>
              </div>
              <div className="h-px bg-gray-200 my-2"></div>
              <div className="flex justify-between">
                <div className="h-5 w-12 bg-gray-200 animate-pulse rounded"></div>
                <div className="h-5 w-20 bg-gray-200 animate-pulse rounded"></div>
              </div>
            </div>
            <div className="w-full h-12 bg-gray-200 animate-pulse rounded-full mb-2"></div>
            <div className="h-3 w-48 bg-gray-200 animate-pulse rounded mx-auto"></div>
          </div>
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 bg-white shadow-lg px-4 py-3 flex items-center justify-between lg:hidden z-50">
        <div>
          <div className="h-3 w-24 bg-gray-200 animate-pulse rounded mb-1"></div>
          <div className="h-5 w-20 bg-gray-200 animate-pulse rounded"></div>
        </div>
        <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-full"></div>
      </div>
    </main>
  );
};

// Helper for INR formatting
function formatINR(amount) {
  if (amount === undefined || amount === null) return "";
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

export default function ExperienceDetailPage() {
  const { id } = useParams();
  const [experience, setExperience] = useState(null);
  const [loading, setLoading] = useState(true);
  const imageStripRef = useRef(null);

  // UI states
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [participants, setParticipants] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [participantsError, setParticipantsError] = useState("");

  // Save functionality states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Image lightbox states
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);

  const advancePercent = experience?.host?.commissionPercentage ? (experience.host.commissionPercentage / 100) : 0.15;
  const paymentMethod = experience?.paymentMethod || 'BOTH';
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    document.body.style.overflow = showBooking ? "hidden" : "";
    return () => (document.body.style.overflow = "");
  }, [showBooking]);

  // Keyboard navigation for image modal
  useEffect(() => {
    if (!showImageModal || !experience) return;
    
    const images = experience?.images?.length > 0
      ? experience.images
      : (experience?.imageUrl && experience.imageUrl !== "null" ? [experience.imageUrl] : ["/images/placeholders/Rectangle_1.png"]);
    
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowImageModal(false);
      } else if (e.key === 'ArrowLeft' && selectedImageIndex > 0) {
        setSelectedImageIndex(selectedImageIndex - 1);
      } else if (e.key === 'ArrowRight' && selectedImageIndex < images.length - 1) {
        setSelectedImageIndex(selectedImageIndex + 1);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showImageModal, selectedImageIndex, experience]);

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

  // Check authentication and saved status
  useEffect(() => {
    const checkAuthAndSavedStatus = async () => {
      try {
        const auth = localStorage.getItem("auth");
        const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
        if (!auth && !userCookie) {
          setIsAuthenticated(false);
          return;
        }
        setIsAuthenticated(true);

        if (id) {
          const res = await fetch("/api/account/saved");
          if (res.ok) {
            const saved = await res.json();
            const isExperienceSaved = saved.some((exp) => exp.id === id);
            setIsSaved(isExperienceSaved);
          }
        }
      } catch (error) {
        console.error("Error checking saved status:", error);
      }
    };
    checkAuthAndSavedStatus();
  }, [id]);

  // Set default package on experience load
  useEffect(() => {
    if (experience) {
      const packages = experience.packages || [];
      setSelectedPackage(packages[0]);
    }
  }, [experience]);

  // Toggle save functionality
  const toggleSave = async () => {
    const auth = localStorage.getItem("auth");
    const userCookie = document.cookie.split("; ").find((row) => row.startsWith("user="));
    if (!auth && !userCookie) {
      window.location.href = "/auth/login?callbackUrl=" + encodeURIComponent(window.location.pathname);
      return;
    }

    try {
      if (!isSaved) {
        await fetch("/api/account/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ experienceId: id }),
        });
      } else {
        await fetch("/api/account/saved", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ experienceId: id }),
        });
      }
      setIsSaved(!isSaved);
    } catch (error) {
      console.error("Error toggling save:", error);
    }
  };

  const packages = experience?.packages || [];
  const pricePerPerson = selectedPackage ? selectedPackage.pricePerPerson : (experience?.price || 0);
  const totalPrice = participants ? pricePerPerson * Number(participants) : 0;
  const galleryImages = experience?.images?.length > 0
    ? experience.images
    : (experience?.imageUrl && experience.imageUrl !== "null" ? [experience.imageUrl] : ["/images/placeholders/Rectangle_1.png"]);

  const scrollImages = (direction) => {
    if (!imageStripRef.current) return;
    const scrollAmount = 320;
    imageStripRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth'
    });
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] flex flex-col font-sans">
      <div className="relative z-50">
        <Navigation />
      </div>

      {loading ? (
        <ExperienceDetailSkeleton />
      ) : !experience ? (
        <div className="h-[80vh] flex flex-col items-center justify-center text-gray-400">
          <Info className="w-16 h-16 mb-4 opacity-50" />
          <h2 className="text-2xl font-semibold">Experience not found.</h2>
        </div>
      ) : (
        <motion.main
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex-grow px-2 py-4 sm:px-6 sm:py-8 pt-20 relative z-10 w-full max-w-7xl mx-auto"
        >
          <div className="flex flex-col lg:flex-row gap-8 mb-8">
            {/* Left Column - Images and Content */}
            <div className="flex-1 lg:max-w-[calc(100%-380px)]">
              {/* Image strip */}
              <div className="relative mb-6 pt-[4rem]">
              <div className="flex gap-4 overflow-x-auto px-2 scrollbar-hide scroll-smooth" ref={imageStripRef}>
                {galleryImages.map((img, i) => (
                  <div 
                    key={i} 
                    className="rounded-2xl bg-gray-100 h-56 sm:h-64 w-48 sm:w-64 flex-shrink-0 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => {
                      setSelectedImageIndex(i);
                      setShowImageModal(true);
                    }}
                  >
                    <img
                      src={img || "/images/placeholders/Rectangle_1.png"}
                      alt={`Gallery ${i + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.src = "/images/placeholders/Rectangle_1.png"; }}
                    />
                  </div>
                ))}
              </div>
              {galleryImages.length > 3 && (
                <div className="absolute inset-y-0 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <button
                    type="button"
                    onClick={() => scrollImages('left')}
                    className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 shadow border border-gray-200 flex items-center justify-center hover:bg-white"
                    aria-label="Previous images"
                  >
                    <FaChevronDown className="w-4 h-4 text-gray-700 rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollImages('right')}
                    className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 shadow border border-gray-200 flex items-center justify-center hover:bg-white"
                    aria-label="Next images"
                  >
                    <FaChevronDown className="w-4 h-4 text-gray-700 -rotate-90" />
                  </button>
                </div>
              )}
            </div>

            {/* Title Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 text-sm md:text-base font-medium mb-2">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white shadow-sm border border-gray-100 rounded-full text-gray-700">
                    <MapPin className="w-4 h-4 text-[#327D81]" />
                    <span>{experience.locationName || experience.location?.name || "Location"}</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-white shadow-sm border border-gray-100 rounded-full text-gray-700">
                    <div className="w-5 h-5 bg-[#327D81] rounded-full flex items-center justify-center text-white text-xs font-bold uppercase">
                      {experience.host?.name?.charAt(0) || "H"}
                    </div>
                    <span>Hosted by <span className="font-bold text-gray-900">{experience.host?.name}</span></span>
                  </div>
                </div>
                <h1 className="text-3xl md:text-5xl lg:text-5xl font-extrabold text-[#111827] leading-tight tracking-tight">
                  {experience.title}
                </h1>
              </div>

              {isAuthenticated && (
                <button
                  onClick={toggleSave}
                  className="group flex items-center justify-center w-12 h-12 bg-white rounded-full shadow-sm hover:shadow-md border border-gray-200 transition-all duration-300 transform hover:scale-105"
                  title={isSaved ? "Remove from saved" : "Save experience"}
                >
                  <Heart
                    className={`w-6 h-6 transition-colors duration-300 ${isSaved ? "fill-red-500 text-red-500" : "text-gray-400 group-hover:text-red-400"}`}
                  />
                </button>
              )}
            </div>

            {/* About Section */}
              <section className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">
                  About Experience
                </h2>
                <div className="text-gray-600 leading-relaxed text-sm font-normal whitespace-pre-line">
                  {experience.description}
                </div>
              </section>

              {/* Highlights Section */}
              {experience?.highlights?.length > 0 && (
                <section className="mb-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-3">
                    Tour Highlights
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {experience.highlights.map((h, i) => (
                      <div key={i} className="flex gap-3 items-start bg-white p-4 rounded-xl shadow-sm border border-gray-100 transition-all hover:shadow-md group">
                        <div className="bg-[#EDFBFB] p-2 rounded-full mt-0.5 group-hover:bg-[#327D81] transition-colors">
                          <Star className="w-3.5 h-3.5 text-[#327D81] group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-gray-700 text-sm font-medium leading-relaxed">{h}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* What's Included / Not Included */}
              <section className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="relative">
                    <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <div className="p-1.5 bg-emerald-50 rounded-lg">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      </div>
                      What's Included
                    </h3>
                    <ul className="space-y-2">
                      {selectedPackage?.inclusions?.length > 0 ? (
                        selectedPackage.inclusions.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-gray-700 text-sm font-normal pb-2 border-b border-gray-50 last:border-0 last:pb-0">
                            <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : experience.includes?.length > 0 ? (
                        experience.includes.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-gray-700 text-sm font-normal pb-2 border-b border-gray-50 last:border-0 last:pb-0">
                            <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-gray-400 italic text-sm">No inclusions specified</li>
                      )}
                    </ul>
                  </div>
                  <div className="relative">
                    <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <div className="p-1.5 bg-red-50 rounded-lg">
                        <X className="w-4 h-4 text-red-600" />
                      </div>
                      Not Included
                    </h3>
                    <ul className="space-y-2">
                      {selectedPackage?.notIncluded?.length > 0 ? (
                        selectedPackage.notIncluded.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-gray-500 text-sm font-normal pb-2 border-b border-gray-50 last:border-0 last:pb-0">
                            <X className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : experience.notIncluded?.length > 0 ? (
                        experience.notIncluded.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-gray-500 text-sm font-normal pb-2 border-b border-gray-50 last:border-0 last:pb-0">
                            <X className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-gray-400 italic text-sm">No exclusions specified</li>
                      )}
                    </ul>
                  </div>
                </div>
              </section>

            </div>

            {/* Right Column - Booking Card */}
            <div className="w-full lg:w-[350px] lg:flex-shrink-0">
              <div className="hidden lg:block border rounded-2xl p-6 shadow-md bg-white sticky top-24 h-fit">
                <div className="mb-4">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Starting From</p>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-black text-[#111827] tracking-tight">{formatINR(selectedPackage?.pricePerPerson || experience.price)}</span>
                    <span className="text-gray-500 font-medium">/person</span>
                  </div>
                  <div className="text-sm text-gray-400 line-through font-semibold">
                    {formatINR(experience.price)}
                  </div>
                </div>

                <div className="h-px bg-gray-200 my-4"></div>

                {/* Package Selector */}
                {packages?.length > 0 && (
                  <div className="mb-4">
                    <label className="text-sm font-semibold text-gray-700 mb-2 block">Select Package</label>
                    <div className="relative">
                      <button
                        type="button"
                        className="w-full h-12 bg-[#fafbfc] hover:bg-[#EDFBFB] border-2 border-transparent hover:border-[#327D81]/30 transition-all rounded-xl px-4 flex items-center justify-between group focus:outline-none focus:border-[#327D81]"
                        onClick={() => setIsDropdownOpen((o) => !o)}
                      >
                        <span className="text-sm font-semibold text-gray-900">{selectedPackage?.name || "Select"}</span>
                        <FaChevronDown className={`text-gray-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
                      </button>

                      <AnimatePresence>
                        {isDropdownOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: -10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className="absolute top-full left-0 right-0 mt-2 z-50 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden"
                          >
                            <div className="py-1 max-h-60 overflow-y-auto">
                              {packages.map(pkg => (
                                <div
                                  key={pkg.id}
                                  className={`px-4 py-3 cursor-pointer flex items-center justify-between transition-colors ${selectedPackage?.id === pkg.id ? "bg-[#EDFBFB]" : "hover:bg-gray-50"}`}
                                  onClick={() => {
                                    setSelectedPackage(pkg);
                                    setIsDropdownOpen(false);
                                  }}
                                >
                                  <span className={`text-sm font-semibold ${selectedPackage?.id === pkg.id ? 'text-[#327D81]' : 'text-gray-700'}`}>{pkg.name}</span>
                                  <span className="text-sm font-black text-gray-900">{formatINR(pkg.pricePerPerson)}</span>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                {/* Date and Guests */}
                <div className="flex gap-2 mb-4">
                  <div className="flex-1 relative">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                      <FaCalendarAlt className="text-[#327D81]" size={14} />
                    </div>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={e => setSelectedDate(e.target.value)}
                      min={today}
                      className="w-full h-10 pl-9 pr-2 bg-[#fafbfc] border-2 border-transparent focus:border-[#327D81] rounded-lg text-xs font-semibold text-gray-900 transition-all outline-none cursor-pointer"
                      onFocus={(e) => e.target.showPicker?.()}
                    />
                  </div>
                  <div className="flex-1 relative">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                      <FaUserFriends className="text-[#327D81]" size={14} />
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={selectedPackage?.maxParticipants || experience.maxParticipants || 50}
                      value={participants}
                      placeholder="Guests"
                      onChange={e => {
                        const value = e.target.value;
                        setParticipants(value);
                        if (value === "") { setParticipantsError(""); }
                        else {
                          const numValue = Number(value);
                          const maxParticipants = selectedPackage?.maxParticipants || experience.maxParticipants || 50;
                          if (numValue < 1) setParticipantsError("Min 1 guest");
                          else if (numValue > maxParticipants) setParticipantsError(`Max ${maxParticipants} guests`);
                          else setParticipantsError("");
                        }
                      }}
                      onBlur={() => { if (participants === "") setParticipantsError("Required"); }}
                      className={`w-full h-10 pl-9 pr-2 bg-[#fafbfc] hover:bg-[#EDFBFB] border-2 focus:border-[#327D81] rounded-lg text-xs font-semibold text-gray-900 transition-all outline-none ${participantsError ? "border-red-400 bg-red-50" : "border-transparent"}`}
                    />
                  </div>
                </div>
                {participantsError && (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs font-bold text-red-500 mt-1 ml-1 mb-2">{participantsError}</motion.p>
                )}

                {/* Price Breakdown */}
                {participants && !participantsError && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm font-medium text-gray-600">
                      <span>{formatINR(selectedPackage?.pricePerPerson || experience.price)} x {participants}</span>
                      <span className="text-gray-900 font-bold">{formatINR(totalPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium text-gray-600">
                      <span>Platform fee</span>
                      <span className="text-gray-900 font-bold">{formatINR(0)}</span>
                    </div>
                    <div className="h-px bg-gray-200 my-2"></div>
                    <div className="flex justify-between">
                      <span className="text-base font-bold text-gray-900">Total</span>
                      <span className="text-xl font-black text-[#13294B]">{formatINR(totalPrice)}</span>
                    </div>
                  </motion.div>
                )}

                {/* Book Button */}
                <div className="w-full mb-2">
                  <BookingBtn
                    isDisabled={!!participantsError || !participants || !selectedDate}
                    amount={totalPrice}
                    advancePercent={advancePercent}
                    paymentMethod={paymentMethod}
                    bookingData={{
                      experienceId: experience?.id,
                      packageId: selectedPackage?.id,
                      participants,
                      date: selectedDate,
                    }}
                  />
                </div>
                <div className="text-center">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="w-3 h-3" />
                    Free cancellation up to 24h before
                  </span>
                </div>
              </div>
            </div>


          </div>

          {/* MOBILE STICKY BOTTOM BAR */}
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 shadow-[0_-10px_40px_rgba(0,0,0,0.05)] px-5 py-4 flex items-center justify-between lg:hidden z-[60]">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">Starting From</p>
              <p className="text-xl font-black text-[#111827]">
                {formatINR(selectedPackage?.pricePerPerson ?? experience.price)}
                <span className="text-xs font-medium text-gray-500 ml-1 uppercase">/person</span>
              </p>
            </div>
            <button
              onClick={() => setShowBooking(true)}
              className="bg-[#13294B] hover:bg-[#0f213d] text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg shadow-[#13294B]/30 transition-all active:scale-95"
            >
              Book Now
            </button>
          </div>

        </motion.main>
      )}

      {/* Image Lightbox Modal */}
      <AnimatePresence>
        {showImageModal && selectedImageIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setShowImageModal(false)}
          >
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
              aria-label="Close"
            >
              <FaTimes className="w-5 h-5" />
            </button>

            {galleryImages.length > 1 && selectedImageIndex > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex(selectedImageIndex - 1);
                }}
                className="absolute left-4 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
                aria-label="Previous image"
              >
                <FaChevronDown className="w-6 h-6 rotate-90" />
              </button>
            )}

            {galleryImages.length > 1 && selectedImageIndex < galleryImages.length - 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex(selectedImageIndex + 1);
                }}
                className="absolute right-4 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10"
                aria-label="Next image"
              >
                <FaChevronDown className="w-6 h-6 -rotate-90" />
              </button>
            )}

            <div className="relative max-w-7xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
              <img
                src={galleryImages[selectedImageIndex] || "/images/placeholders/Rectangle_1.png"}
                alt={`Gallery ${selectedImageIndex + 1}`}
                className="w-full h-full object-contain rounded-lg"
                onError={(e) => { e.currentTarget.src = "/images/placeholders/Rectangle_1.png"; }}
              />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-full text-sm font-medium">
                {selectedImageIndex + 1} / {galleryImages.length}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}