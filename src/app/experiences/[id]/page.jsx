'use client';
import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Navigation from "@/components/Navigation";
import Location from "../../../assets/icons/location.png"
import Image from "next/image";
import { FaCalendarAlt, FaUserFriends, FaChevronDown, FaTimes } from "react-icons/fa";
import { Heart, MapPin, CheckCircle2, X, Clock, Info, Check, Star } from "lucide-react";
import Footer from "@/components/Footer";
import BookingBtn from "@/components/BookingBtn";
import { motion, AnimatePresence } from "framer-motion";
import { CURRENCY_SYMBOL } from "@/lib/constants";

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
  return `${CURRENCY_SYMBOL}${Number(amount).toLocaleString("en-IN")}`;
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
  const [activeIndex, setActiveIndex] = useState(1);
  const [showFullItinerary, setShowFullItinerary] = useState(false);

  // Derived data
  const packages = experience?.packages || [];
  const sortedPackages = [...packages].sort((a, b) => {
    const aPrice = Number(a?.pricePerPerson ?? Infinity);
    const bPrice = Number(b?.pricePerPerson ?? Infinity);
    return aPrice - bPrice;
  });
  const pricePerPerson = selectedPackage ? selectedPackage.pricePerPerson : (experience?.price || 0);
  const totalPrice = participants ? pricePerPerson * Number(participants) : 0;
  const galleryImages = experience?.images?.length > 0
    ? experience.images
    : (experience?.imageUrl && experience.imageUrl !== "null" ? [experience.imageUrl] : ["/images/placeholders/Rectangle_1.png"]);

  const scrollImages = (direction) => {
    if (!imageStripRef.current) return;
    const container = imageStripRef.current;
    
    let nextIndex;
    if (direction === 'left') {
      nextIndex = Math.max(0, activeIndex - 1);
    } else {
      nextIndex = Math.min(galleryImages.length - 1, activeIndex + 1);
    }
    
    setActiveIndex(nextIndex);
    
    // Smoothly scroll to the new active index
    const images = container.children;
    if (images[nextIndex]) {
      const target = images[nextIndex];
      // Fixed width calculation prevents jumping
      const targetWidth = target.offsetWidth;
      const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (targetWidth / 2);
      container.scrollTo({
        left: scrollPosition,
        behavior: 'smooth'
      });
    }
  };

  // Save functionality states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Image lightbox states
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const platformCommissionPercent = Number(experience?.host?.commissionPercentage || 20);
  const advancePercent = Number.isFinite(platformCommissionPercent) && platformCommissionPercent > 0
    ? platformCommissionPercent / 100
    : 0.2;
  const paymentMethod = experience?.paymentMethod || 'BOTH';
  const today = new Date().toISOString().split("T")[0];
  const advancePayNow = totalPrice > 0 ? Math.ceil(totalPrice * Number(advancePercent || 0)) : 0;
  const remainingPayToHost = Math.max(0, Number(totalPrice || 0) - Number(advancePayNow || 0));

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
      if (!packages.length) return;
      const cheapest = packages.reduce((min, p) => {
        const minPrice = Number(min?.pricePerPerson ?? Infinity);
        const pPrice = Number(p?.pricePerPerson ?? Infinity);
        return pPrice < minPrice ? p : min;
      }, packages[0]);
      // Don't override user's selection if already set
      setSelectedPackage((prev) => prev || cheapest);
    }
  }, [experience]);

  // Center image strip on the activeIndex initially and on resize
  useEffect(() => {
    if (!loading && experience && imageStripRef.current) {
      const timer = setTimeout(() => {
        const container = imageStripRef.current;
        const images = container.children;
        const targetIndex = Math.min(activeIndex, images.length - 1);
        
        if (images[targetIndex]) {
          const target = images[targetIndex];
          const targetWidth = 280; // Corresponds to w-[280px]
          const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (targetWidth / 2);
          container.scrollTo({
            left: scrollPosition,
            behavior: 'smooth'
          });
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [loading, experience]);

  // Auto-scroll logic every 3 seconds
  useEffect(() => {
    if (loading || !experience || isHovering || showImageModal) return;

    const interval = setInterval(() => {
      const container = imageStripRef.current;
      if (!container) return;

      let nextIndex = activeIndex + 1;
      if (nextIndex >= galleryImages.length) {
        nextIndex = 0;
      }
      
      const images = container.children;
      if (images[nextIndex]) {
        const target = images[nextIndex];
        const targetWidth = target.offsetWidth;
        const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (targetWidth / 2);
        container.scrollTo({
          left: scrollPosition,
          behavior: 'smooth'
        });
        setActiveIndex(nextIndex);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [loading, experience, isHovering, showImageModal, activeIndex, galleryImages.length]);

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

  // Add scroll listener to track active index
  useEffect(() => {
    const container = imageStripRef.current;
    if (!container) return;

    const handleScrollUpdate = () => {
      const containerCenter = container.scrollLeft + container.offsetWidth / 2;
      const children = Array.from(container.children);
      
      let closestIndex = 0;
      let minDistance = Infinity;

      children.forEach((child, index) => {
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const distance = Math.abs(containerCenter - childCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestIndex = index;
        }
      });

      if (closestIndex !== activeIndex) {
        setActiveIndex(closestIndex);
      }
    };

    container.addEventListener('scroll', handleScrollUpdate, { passive: true });
    return () => container.removeEventListener('scroll', handleScrollUpdate);
  }, [activeIndex]);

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
                <div 
                  className="flex gap-8 overflow-x-auto pb-12 scrollbar-hide scroll-smooth snap-x snap-mandatory py-10" 
                  ref={imageStripRef}
                  onMouseEnter={() => setIsHovering(true)}
                  onMouseLeave={() => setIsHovering(false)}
                  style={{ 
                    paddingLeft: 'calc(50% - 150px)', 
                    paddingRight: 'calc(50% - 150px)'
                  }}
                >
                  {galleryImages.map((img, i) => (
                    <div 
                      key={i} 
                      className={`rounded-[2rem] bg-gray-100 flex-shrink-0 overflow-hidden cursor-pointer shadow-lg transition-all duration-700 ease-in-out snap-center relative ${
                        // Use consistent container size to prevent layout jumping
                        "w-[300px] sm:w-[450px] md:w-[600px] h-[350px] sm:h-[450px] md:h-[550px]"
                      } ${
                        i === activeIndex 
                          ? "z-10 scale-110 opacity-100 shadow-2xl" 
                          : "z-0 scale-90 opacity-30 grayscale-[20%]"
                      }`}
                      onClick={() => {
                        if (i !== activeIndex) {
                          const container = imageStripRef.current;
                          const target = container.children[i];
                          const scrollPosition = target.offsetLeft - (container.offsetWidth / 2) + (target.offsetWidth / 2);
                          container.scrollTo({ left: scrollPosition, behavior: 'smooth' });
                          setActiveIndex(i);
                        } else {
                          setSelectedImageIndex(i);
                          setShowImageModal(true);
                        }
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
              {galleryImages.length > 1 && (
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
            <div className="mb-8">
              <div className="flex items-center gap-1.5 text-[#327D81] font-bold text-sm mb-3">
                <MapPin className="w-4 h-4" />
                <span>{experience.locationName || experience.location?.name || "Location"}</span>
              </div>
              
              <div className="flex justify-between items-start gap-4 mb-4">
                <h1 className="text-2xl md:text-4xl font-extrabold text-[#111827] leading-tight tracking-tight">
                  {experience.title}
                </h1>
                {isAuthenticated && (
                  <button
                    onClick={toggleSave}
                    className="flex-shrink-0 group flex items-center justify-center w-10 h-10 bg-white rounded-full shadow-sm hover:shadow-md border border-gray-100 transition-all duration-300"
                    title={isSaved ? "Remove from saved" : "Save experience"}
                  >
                    <Heart
                      className={`w-5 h-5 transition-colors duration-300 ${isSaved ? "fill-red-500 text-red-500" : "text-gray-400 group-hover:text-red-400"}`}
                    />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-bold text-gray-900">
                {experience.host?.id && (
                  <a
                    href={`/hosts/${experience.host.id}`}
                    className="group inline-flex max-w-full items-center gap-2 rounded-full border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#327D81]/40 hover:bg-[#EDFBFB]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#327D81] text-xs font-black text-white ring-2 ring-white">
                      {experience.host.profilePicture ? (
                        <img
                          src={experience.host.profilePicture}
                          alt={experience.host.name || "Host"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        (experience.host.name || "MM")
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((part) => part[0]?.toUpperCase())
                          .join("") || "MM"
                      )}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-[#327D81]">
                        Meet your host
                      </span>
                      <span className="block max-w-[11rem] truncate text-sm font-extrabold text-gray-950 group-hover:text-[#327D81]">
                        {experience.host.name || "Mindset Mingle Host"}
                      </span>
                    </span>
                  </a>
                )}
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-gray-900" />
                  <span>
                    {(() => {
                      const durations = [
                        experience.duration,
                        ...(experience.packages?.map(p => p.duration) || [])
                      ].filter(Boolean);
                      
                      const uniqueDurations = [...new Set(durations)];
                      
                      if (uniqueDurations.length === 0) return "N/A";
                      if (uniqueDurations.length === 1) return uniqueDurations[0];
                      
                      // Helper to parse duration string to a sortable numeric value (minutes)
                      const toMinutes = (str) => {
                        const num = parseFloat(str.match(/[\d.]+/)?.[0] || 0);
                        const unit = str.toLowerCase();
                        if (unit.includes('hour')) return num * 60;
                        if (unit.includes('day')) return num * 1440;
                        return num; // default to minutes
                      };

                      // Sort based on numeric duration
                      const sorted = uniqueDurations.sort((a, b) => toMinutes(a) - toMinutes(b));
                      const min = sorted[0];
                      const max = sorted[sorted.length - 1];
                      
                      return min === max ? min : `${min} - ${max}`;
                    })()}
                  </span>
                </div>
              </div>
            </div>

            <hr className="border-gray-200/60 mb-10" />

            {/* About Section */}
              <section className="mb-10">
                <h2 className="text-xl font-extrabold text-gray-900 mb-6">
                  About This
                </h2>
                <div className="text-gray-700 leading-relaxed text-sm md:text-base font-normal whitespace-pre-line">
                  {experience.description}
                </div>
              </section>

              {experience.reviews?.length > 0 && (
                <section className="mb-10">
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-extrabold text-gray-900">Guest Reviews</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {Number(experience.avgRating || 0).toFixed(1)} average from {experience.reviewCount || experience.reviews.length} review{(experience.reviewCount || experience.reviews.length) === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {experience.reviews.slice(0, 4).map((review) => {
                      const reviewName = `${review.user?.firstName || ""} ${review.user?.lastName || ""}`.trim() || "Guest";
                      return (
                        <div key={review.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <p className="font-bold text-gray-900">{reviewName}</p>
                            <div className="flex items-center gap-0.5 text-amber-400">
                              {Array.from({ length: Number(review.rating || 0) }).map((_, index) => (
                                <Star key={index} className="h-4 w-4 fill-current" />
                              ))}
                            </div>
                          </div>
                          {review.comment && (
                            <p className="text-sm leading-6 text-gray-600">{review.comment}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Venue Link Section */}
              {experience.venueLink && (
                <section className="mb-10">
                  <h3 className="text-xl font-extrabold text-gray-900 mb-4">
                    Venue Location
                  </h3>
                  <a
                    href={experience.venueLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#EDFBFB] hover:bg-[#327D81] text-[#327D81] hover:text-white border-2 border-[#327D81] rounded-xl font-semibold text-sm transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>View on Map</span>
                  </a>
                </section>
              )}

              {/* Highlights Section */}
              {experience?.highlights?.length > 0 && (
                <section className="mb-10">
                  <h3 className="text-xl font-extrabold text-gray-900 mb-6">
                    Tour Highlights
                  </h3>
                  <div className="space-y-4">
                    {experience.highlights.map((h, i) => (
                      <div key={i} className="flex items-start gap-3 text-gray-900 text-sm md:text-base font-medium">
                        <span className="shrink-0 mt-2 w-1 h-1 rounded-full bg-black"></span>
                        <span className="leading-relaxed">{h}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Itinerary Section */}
              {(() => {
                const schedule = selectedPackage?.schedule || experience?.packages?.find(p => p.schedule && p.schedule.length > 0)?.schedule || [];
                if (schedule.length === 0) return null;

                const visibleItems = schedule.slice(0, 3);
                const remainingCount = schedule.length - 3;

                return (
                  <section className="mb-12">
                    <h3 className="text-xl font-bold text-gray-900 mb-5">
                      Experience Itinerary
                    </h3>
                    
                    <div className="space-y-4">
                      {visibleItems.map((item, i) => (
                        <motion.div 
                          key={i}
                          initial={{ opacity: 0, y: 10 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: i * 0.05 }}
                          className="group flex gap-5 bg-white p-5 rounded-2xl border-2 border-gray-100 hover:border-[#327D81]/30 transition-all duration-300 shadow-sm hover:shadow-md"
                        >
                           <div className="flex flex-col items-center gap-2 pt-1">
                              <div className="w-6 h-6 rounded-full border-2 border-[#327D81] flex items-center justify-center bg-white shrink-0 group-hover:bg-[#327D81] transition-colors duration-300">
                                 <div className="w-1.5 h-1.5 rounded-full bg-[#327D81] group-hover:bg-white transition-colors duration-300" />
                              </div>
                              {i !== visibleItems.length - 1 && (
                                <div className="w-0.5 flex-1 bg-gray-100 group-hover:bg-[#327D81]/20 transition-colors duration-300" />
                              )}
                           </div>
                           <div className="pb-1">
                              <span className="text-xs font-black text-[#327D81]/40 uppercase tracking-widest mb-1 block group-hover:text-[#327D81] transition-colors duration-300">
                                 Step {(i + 1).toString().padStart(2, '0')}
                              </span>
                              <p className="text-gray-700 text-sm md:text-base font-semibold leading-relaxed group-hover:text-gray-900 transition-colors duration-300">
                                {item}
                              </p>
                           </div>
                        </motion.div>
                      ))}

                      {remainingCount > 0 && (
                        <button 
                          onClick={() => setShowFullItinerary(true)}
                          className="w-full group flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#327D81]/40 hover:bg-[#EDFBFB]/30 transition-all duration-300"
                        >
                          <span className="text-sm font-bold text-[#327D81]">
                            See {remainingCount} more steps
                          </span>
                          <FaChevronDown className="w-3 h-3 text-[#327D81] transition-transform group-hover:translate-y-0.5" />
                        </button>
                      )}
                    </div>

                    {/* Itinerary Modal */}
                    <AnimatePresence>
                      {showFullItinerary && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowFullItinerary(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                          />
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-2xl max-h-[85vh] bg-white rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
                          >
                            <div className="p-8 pb-4 flex items-center justify-between">
                              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Full Itinerary</h3>
                              <button 
                                onClick={() => setShowFullItinerary(false)}
                                className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center hover:bg-gray-100 transition-colors"
                              >
                                <X className="w-5 h-5 text-gray-500" />
                              </button>
                            </div>
                            
                            <div className="flex-1 overflow-y-auto p-8 pt-4 space-y-4">
                              {schedule.map((item, i) => (
                                <div key={i} className="group flex gap-5 bg-gray-50 p-5 rounded-2xl border-2 border-transparent hover:border-[#327D81]/30 transition-all duration-300">
                                   <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-sm shrink-0">
                                      <span className="text-xs font-black text-[#327D81]">{(i + 1).toString().padStart(2, '0')}</span>
                                   </div>
                                   <p className="text-gray-700 text-sm md:text-base font-semibold leading-relaxed group-hover:text-gray-900 transition-colors duration-300">
                                      {item}
                                   </p>
                                </div>
                              ))}
                            </div>
                            
                            <div className="p-8 pt-4 bg-gray-50/50 border-t border-gray-100 italic">
                               <p className="text-[11px] text-gray-400 text-center font-medium">
                                  * Itinerary details may vary slightly based on conditions and group pace.
                               </p>
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </section>
                );
              })()}

              {/* Packages Section */}
              {experience?.packages?.length > 0 && (
                <section className="mb-8">
                  <h3 className="text-xl font-bold text-gray-900 mb-5">
                    Packages
                  </h3>
                  <div className="space-y-4">
                    {sortedPackages.map((pkg) => {
                      const isSelected = selectedPackage?.id === pkg.id;
                      return (
                        <motion.div
                          key={pkg.id}
                          layout
                          onClick={() => setSelectedPackage(pkg)}
                          className={`cursor-pointer rounded-2xl border-2 transition-all duration-300 overflow-hidden bg-white ${
                            isSelected 
                              ? "border-[#327D81] shadow-md shadow-[#327D81]/10" 
                              : "border-gray-100 hover:border-gray-200"
                          }`}
                        >
                          {/* Package Header */}
                          <div className={`p-5 flex items-start justify-between gap-4 transition-colors duration-300 ${isSelected ? "bg-[#327D81]/5 pb-4 border-b border-[#327D81]/10" : "hover:bg-gray-50/50"}`}>
                            <div className="flex items-start gap-4">
                              <div className={`w-6 h-6 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all duration-300 ${
                                isSelected ? "border-[#327D81] bg-white" : "border-gray-300"
                              }`}>
                                {isSelected && <motion.div layoutId="package-dot" className="w-2.5 h-2.5 rounded-full bg-[#327D81]" />}
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                <h4 className="text-lg md:text-xl font-extrabold text-gray-900 leading-tight">
                                  {pkg.name}
                                </h4>
                                {pkg.duration && (
                                  <span className="px-3 py-1 bg-[#EDFBFB] border border-[#327D81]/20 text-[#327D81] text-[10px] md:text-xs font-bold rounded-full uppercase tracking-tight">
                                    {pkg.duration}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-right whitespace-nowrap">
                              <span className="text-xl md:text-2xl font-black text-[#327D81] tracking-tight">
                                {formatINR(pkg.pricePerPerson)}
                              </span>
                              <span className="text-gray-400 text-xs md:text-sm font-medium ml-1">/Person</span>
                            </div>
                          </div>

                          {/* Package Details (only if selected) */}
                          <AnimatePresence>
                            {isSelected && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3, ease: "easeInOut" }}
                              >
                                <div className="p-5 pt-2">
                                  {/* Full Width Column (Highlights) */}
                                  <div className="space-y-2.5">
                                    {pkg.highlights?.length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
                                        {pkg.highlights.map((h, idx) => (
                                          <div key={idx} className="text-gray-700 text-sm font-medium flex items-start gap-2.5">
                                            <div className="w-1.5 h-1.5 rounded-full bg-[#327D81]/40 shrink-0 mt-1.5" />
                                            <span>{h}</span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-gray-400 text-xs italic">No highlights specified</p>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* What's Included / Not Included */}
              {(() => {
                const hasInclusions = selectedPackage?.inclusions?.length > 0 || experience.includes?.length > 0;
                const hasExclusions = selectedPackage?.notIncluded?.length > 0 || experience.notIncluded?.length > 0;
                const onlyOne = (hasInclusions && !hasExclusions) || (!hasInclusions && hasExclusions);

                if (!hasInclusions && !hasExclusions) return null;

                return (
                  <section className="mt-8">
                    <div className={`grid gap-4 ${onlyOne ? 'grid-cols-1 max-w-2xl' : 'grid-cols-1 md:grid-cols-2'}`}>
                      {/* Inclusions Box */}
                      {hasInclusions && (
                        <div className="bg-[#F0FFF4] border border-[#C6F6D5] rounded-2xl p-6 sm:p-8">
                          <h3 className="text-xl font-bold text-gray-900 mb-6 font-sans">
                            What's Included
                          </h3>
                          <ul className="space-y-4">
                            {(selectedPackage?.inclusions || experience.includes || []).map((item, idx) => (
                              <li key={idx} className="flex items-start gap-3 text-gray-900 text-sm md:text-base font-medium">
                                <span className="shrink-0 mt-2 w-1 h-1 rounded-full bg-black"></span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Exclusions Box */}
                      {hasExclusions && (
                        <div className="bg-[#FFF5F5] border border-[#FED7D7] rounded-2xl p-6 sm:p-8">
                          <h3 className="text-xl font-bold text-gray-900 mb-6 font-sans">
                            Not Included
                          </h3>
                          <ul className="space-y-4">
                            {(selectedPackage?.notIncluded || experience.notIncluded || []).map((item, idx) => (
                              <li key={idx} className="flex items-start gap-3 text-gray-900 text-sm md:text-base font-medium">
                                <span className="shrink-0 mt-2 w-1 h-1 rounded-full bg-black"></span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </section>
                );
              })()}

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
                              {sortedPackages.map(pkg => (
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
                    {paymentMethod !== 'FULL' && totalPrice > 0 && (
                      <div className="pt-2 space-y-1">
                        <div className="flex justify-between text-sm font-semibold text-gray-600">
                          <span>
                            Advance (pay now){" "}
                            <span className="text-xs font-bold text-gray-400">
                              ({Math.round(Number(advancePercent || 0) * 100)}%)
                            </span>
                          </span>
                          <span className="text-gray-900 font-bold">{formatINR(advancePayNow)}</span>
                        </div>
                        <div className="flex justify-between text-sm font-semibold text-gray-600">
                          <span>Remaining (pay to host)</span>
                          <span className="text-gray-900 font-bold">{formatINR(remainingPayToHost)}</span>
                        </div>
                      </div>
                    )}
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

      {/* Mobile Booking Drawer */}
      <AnimatePresence>
        {showBooking && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBooking(false)}
              className="fixed inset-0 bg-black/40 z-[70] lg:hidden"
            />
            {/* Drawer */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-[2.5rem] z-[80] lg:hidden px-6 pt-8 pb-10 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-black text-gray-900">Book Experience</h3>
                <button 
                  onClick={() => setShowBooking(false)}
                  className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-900"
                >
                  <FaTimes />
                </button>
              </div>

              {/* Date & Guests (Mobile) - Moved to top for better visibility */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Date</label>
                  <div className="relative">
                    <FaCalendarAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-[#327D81] w-3.5 h-3.5 pointer-events-none z-10" />
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={e => setSelectedDate(e.target.value)}
                      min={today}
                      onClick={(e) => {
                        try {
                          e.target.showPicker();
                        } catch (err) {
                          console.log("showPicker not supported");
                        }
                      }}
                      style={{ colorScheme: 'light' }}
                      className="w-full h-14 pl-11 pr-4 bg-gray-50 border-transparent border-2 focus:border-[#327D81] focus:bg-white rounded-2xl text-sm font-bold text-gray-900 outline-none cursor-pointer appearance-none transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Guests</label>
                  <div className="relative">
                    <FaUserFriends className="absolute left-4 top-1/2 -translate-y-1/2 text-[#327D81] w-4 h-4" />
                    <input
                      type="number"
                      min={1}
                      max={selectedPackage?.maxParticipants || experience.maxParticipants || 50}
                      value={participants}
                      onChange={e => {
                        const val = e.target.value;
                        setParticipants(val);
                        if (Number(val) > (selectedPackage?.maxParticipants || experience.maxParticipants || 50)) {
                          setParticipantsError(`Max ${selectedPackage?.maxParticipants || experience.maxParticipants || 50} guests`);
                        } else if (Number(val) < 1 && val !== "") {
                          setParticipantsError("Min 1 guest");
                        } else {
                          setParticipantsError("");
                        }
                      }}
                      className="w-full h-14 pl-11 pr-4 bg-gray-50 border-transparent border-2 focus:border-[#327D81] focus:bg-white rounded-2xl text-sm font-bold text-gray-900 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
              {participantsError && <p className="text-xs font-bold text-red-500 mb-4 -mt-2 ml-1">{participantsError}</p>}

              {/* Package Selector (Mobile) */}
              {packages?.length > 0 && (
                <div className="mb-6">
                  <label className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-3 block">Select Package</label>
                  <div className="space-y-3">
                    {sortedPackages.map(pkg => (
                      <div
                        key={pkg.id}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          selectedPackage?.id === pkg.id 
                            ? "border-[#327D81] bg-[#EDFBFB]" 
                            : "border-gray-100 bg-gray-50/50"
                        }`}
                        onClick={() => setSelectedPackage(pkg)}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span className={`font-bold ${selectedPackage?.id === pkg.id ? 'text-[#327D81]' : 'text-gray-900'}`}>{pkg.name}</span>
                          <span className="font-black text-gray-900">{formatINR(pkg.pricePerPerson)}</span>
                        </div>
                        <p className="text-xs text-gray-500 font-medium">{pkg.duration}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Summary (Mobile) */}
              {participants > 0 && !participantsError && (
                <div className="bg-gray-50 rounded-2xl p-5 mb-8">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-gray-500 font-medium">Items</span>
                    <span className="font-bold text-gray-900">{formatINR(selectedPackage?.pricePerPerson || experience.price)} × {participants}</span>
                  </div>
                  <div className="h-px bg-gray-200 mb-3" />
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-black text-gray-900">Total</span>
                    <span className="text-2xl font-black text-[#13294B]">{formatINR(totalPrice)}</span>
                  </div>
                  {paymentMethod !== 'FULL' && totalPrice > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200 space-y-2">
                      <div className="flex justify-between items-center text-sm font-semibold text-gray-600">
                        <span>
                          Advance (pay now){" "}
                          <span className="text-xs font-bold text-gray-400">
                            ({Math.round(Number(advancePercent || 0) * 100)}%)
                          </span>
                        </span>
                        <span className="font-bold text-gray-900">{formatINR(advancePayNow)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm font-semibold text-gray-600">
                        <span>Remaining (pay to host)</span>
                        <span className="font-bold text-gray-900">{formatINR(remainingPayToHost)}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <BookingBtn
                isDisabled={!selectedDate || !participants || !!participantsError}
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
              <p className="text-center text-xs font-bold text-emerald-600 mt-4 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Free cancellation up to 24h before
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
