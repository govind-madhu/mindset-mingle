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

  const advancePercent = experience?.host?.commissionPercentage ? (experience.host.commissionPercentage / 100) : 0.15;
  const paymentMethod = experience?.paymentMethod || 'BOTH';
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    document.body.style.overflow = showBooking ? "hidden" : "";
    return () => (document.body.style.overflow = "");
  }, [showBooking]);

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
          className="flex-grow max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 pt-24"
        >
          {/* Main Title & Image Header */}
          <div className="mb-10 w-full animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
              <div className="flex-1">
                <h1 className="text-3xl md:text-5xl lg:text-5xl font-extrabold text-[#111827] leading-tight tracking-tight mb-4">
                  {experience.title}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-sm md:text-base font-medium">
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

            {/* Premium Hero Gallery Layout */}
            <div className="w-full h-[40vh] md:h-[60vh] grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-3 rounded-[2rem] overflow-hidden shadow-sm">
              {(() => {
                let images = experience.images?.length > 0 ? experience.images : (experience.imageUrl && experience.imageUrl !== "null" ? [experience.imageUrl] : ["/images/placeholders/Rectangle_1.png"]);

                return (
                  <>
                    <div className={`col-span-1 md:col-span-2 md:row-span-2 h-full w-full relative group overflow-hidden ${images.length === 1 ? 'md:col-span-4' : ''}`}>
                      <img
                        src={images[0]}
                        alt="Gallery 1"
                        className="w-full h-full object-cover transition-transform duration-[1.5s] ease-out group-hover:scale-105"
                        onError={(e) => { e.currentTarget.src = "/images/placeholders/Rectangle_1.png"; }}
                      />
                      <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors duration-500" />
                    </div>
                    {images.slice(1, Math.min(images.length, 5)).map((img, idx) => (
                      <div key={idx} className="hidden md:block col-span-1 row-span-1 h-full w-full relative group overflow-hidden">
                        <img
                          src={img}
                          alt={`Gallery ${idx + 2}`}
                          className="w-full h-full object-cover transition-transform duration-[1.5s] ease-out group-hover:scale-105"
                          onError={(e) => { e.currentTarget.src = "/images/placeholders/Rectangle_1.png"; }}
                        />
                        <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors duration-500" />
                      </div>
                    ))}
                  </>
                );
              })()}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-12 relative w-full">
            {/* Left Content Column */}
            <div className="flex-1 lg:max-w-[calc(100%-420px)] space-y-12">

              {/* About Section */}
              <section className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#EDFBFB] rounded-bl-[100px] -z-10 opacity-50" />
                <h2 className="text-2xl font-bold text-gray-900 mb-4 items-center flex gap-2">
                  About this Experience
                </h2>
                <div className="text-gray-600 leading-relaxed text-lg font-medium whitespace-pre-line">
                  {experience.description}
                </div>
              </section>

              {/* Highlights Section */}
              {experience?.highlights?.length > 0 && (
                <section>
                  <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                    Tour Highlights
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {experience.highlights.map((h, i) => (
                      <div key={i} className="flex gap-4 items-start bg-white p-5 rounded-2xl shadow-sm border border-gray-100 transition-all hover:shadow-md hover:-translate-y-1 duration-300 group">
                        <div className="bg-[#EDFBFB] p-2.5 rounded-full mt-0.5 group-hover:bg-[#327D81] transition-colors">
                          <Star className="w-4 h-4 text-[#327D81] group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-gray-700 font-semibold leading-relaxed">{h}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Packages Section */}
              {packages?.length > 0 && (
                <section>
                  <h3 className="text-2xl font-bold text-gray-900 mb-6">Select a Package</h3>
                  <div className="grid gap-4">
                    {packages.map((pkg) => {
                      const isSelected = selectedPackage?.id === pkg.id;
                      return (
                        <div
                          key={pkg.id}
                          onClick={() => setSelectedPackage(pkg)}
                          className={`cursor-pointer transition-all duration-300 rounded-[2rem] overflow-hidden border-2 relative ${isSelected
                            ? "border-[#327D81] shadow-lg shadow-[#327D81]/10 bg-white translate-x-1"
                            : "border-transparent bg-white shadow-sm hover:shadow-md hover:border-gray-200"
                            }`}
                        >
                          {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#327D81]" />}
                          <div className={`p-6 sm:p-8 ${isSelected ? 'bg-gradient-to-r from-white to-[#FAFEFE]' : ''}`}>
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-2">
                              <div className="flex items-start gap-4 flex-1">
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-1 transition-all ${isSelected ? "border-[#327D81] bg-[#327D81] shadow-inner" : "border-gray-300 bg-gray-50"
                                  }`}>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center flex-wrap gap-2 mb-1">
                                    <h4 className="text-xl font-bold text-gray-900">{pkg.name}</h4>
                                    {pkg.duration && (
                                      <span className="px-2.5 py-1 text-xs font-bold text-[#327D81] bg-[#EDFBFB] rounded-lg tracking-wide">
                                        {pkg.duration}
                                      </span>
                                    )}
                                  </div>
                                  {pkg.description && <p className="text-gray-500 text-sm mt-1">{pkg.description}</p>}
                                </div>
                              </div>
                              <div className="text-left sm:text-right sm:ml-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                                <div className="text-3xl font-black text-[#13294B]">
                                  {formatINR(pkg.pricePerPerson)}
                                </div>
                                <div className="text-sm font-semibold text-gray-400 mt-1 uppercase tracking-wide">per person</div>
                              </div>
                            </div>

                            <AnimatePresence>
                              {isSelected && (pkg.schedule?.length > 0 || pkg.expenses?.length > 0) && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden"
                                >
                                  <div className="pt-6 border-t border-gray-100 mt-4 grid grid-cols-1 sm:grid-cols-2 gap-8 pl-10">
                                    {pkg.schedule?.length > 0 && (
                                      <div>
                                        <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                                          <Clock className="w-3.5 h-3.5 text-[#327D81]" /> Schedule
                                        </h5>
                                        <ul className="space-y-2">
                                          {pkg.schedule.map((item, idx) => (
                                            <li key={idx} className="text-sm text-gray-700 font-medium flex items-center gap-2">
                                              <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" /> {item}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    {pkg.expenses?.length > 0 && (
                                      <div>
                                        <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                                          <Info className="w-3.5 h-3.5 text-[#327D81]" /> Expenses
                                        </h5>
                                        <ul className="space-y-2">
                                          {pkg.expenses.map((item, idx) => (
                                            <li key={idx} className="text-sm text-gray-700 font-medium flex items-center gap-2">
                                              <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" /> {item}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* What's Included / Not Included */}
              <section className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="relative">
                    <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                      <div className="p-2 bg-emerald-50 rounded-xl">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                      </div>
                      What's Included
                    </h3>
                    <ul className="space-y-4">
                      {selectedPackage?.inclusions?.length > 0 ? (
                        selectedPackage.inclusions.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-4 text-gray-700 font-medium pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                            <Check className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : experience.includes?.length > 0 ? (
                        experience.includes.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-4 text-gray-700 font-medium pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                            <Check className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-gray-400 italic text-sm">No inclusions specified</li>
                      )}
                    </ul>
                  </div>
                  <div className="relative">
                    <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                      <div className="p-2 bg-red-50 rounded-xl">
                        <X className="w-6 h-6 text-red-600" />
                      </div>
                      Not Included
                    </h3>
                    <ul className="space-y-4">
                      {selectedPackage?.notIncluded?.length > 0 ? (
                        selectedPackage.notIncluded.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-4 text-gray-500 font-medium pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                            <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))
                      ) : experience.notIncluded?.length > 0 ? (
                        experience.notIncluded.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-4 text-gray-500 font-medium pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                            <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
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

            {/* Right Column: Sticky Booking Widget (Desktop) */}
            <div className="hidden lg:block w-[400px] flex-shrink-0 relative">
              <div className="sticky top-28 bg-white rounded-[2.5rem] p-8 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] border border-gray-100 z-20">
                <div className="flex items-end justify-between mb-8">
                  <div>
                    <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">Starting From</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-[#111827] tracking-tight">{formatINR(selectedPackage?.pricePerPerson || experience.price)}</span>
                      <span className="text-gray-500 font-medium">/person</span>
                    </div>
                  </div>
                  <div className="text-sm text-gray-400 line-through font-semibold mb-1">
                    {formatINR(experience.price)}
                  </div>
                </div>

                <div className="space-y-5">
                  {/* Package Selector Container */}
                  {packages?.length > 0 && (
                    <div className="w-full">
                      <div className="relative">
                        <button
                          type="button"
                          className="w-full h-16 bg-[#fafbfc] hover:bg-[#EDFBFB] border-2 border-transparent hover:border-[#327D81]/30 transition-all rounded-2xl px-5 flex items-center justify-between group focus:outline-none focus:border-[#327D81]"
                          onClick={() => setIsDropdownOpen((o) => !o)}
                        >
                          <div className="flex flex-col text-left">
                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-0.5">Package</span>
                            <span className="text-sm font-bold text-gray-900 truncate pr-4">
                              {selectedPackage?.name || "Select"}
                            </span>
                          </div>
                          <FaChevronDown className={`text-gray-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
                        </button>

                        <AnimatePresence>
                          {isDropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: -10, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -10, scale: 0.98 }}
                              transition={{ duration: 0.15 }}
                              className="absolute top-full left-0 right-0 mt-3 z-50 bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden"
                            >
                              <div className="py-2 max-h-64 overflow-y-auto">
                                {packages.map(pkg => (
                                  <div
                                    key={pkg.id}
                                    className={`px-5 py-3.5 cursor-pointer flex items-center justify-between transition-colors ${selectedPackage?.id === pkg.id ? "bg-[#EDFBFB]" : "hover:bg-gray-50"
                                      }`}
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

                  {/* Date and Guests container */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                        <FaCalendarAlt className="text-[#327D81]" size={16} />
                      </div>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={e => setSelectedDate(e.target.value)}
                        min={today}
                        className="w-full h-16 pl-12 pr-4 bg-[#fafbfc] border-2 border-transparent focus:border-[#327D81] rounded-2xl text-sm font-semibold text-gray-900 transition-all outline-none cursor-pointer"
                        onFocus={(e) => e.target.showPicker?.()}
                      />
                    </div>

                    <div className="relative">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                        <FaUserFriends className="text-[#327D81]" size={18} />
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
                        className={`w-full h-16 pl-12 pr-4 bg-[#fafbfc] hover:bg-[#EDFBFB] border-2 focus:border-[#327D81] rounded-2xl text-sm font-semibold text-gray-900 transition-all outline-none ${participantsError ? "border-red-400 bg-red-50" : "border-transparent"
                          }`}
                      />
                    </div>
                  </div>
                  {participantsError && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs font-bold text-red-500 mt-1 ml-1">{participantsError}</motion.p>
                  )}
                </div>

                {/* Price Breakdown */}
                {participants && !participantsError && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-8 mb-6 p-5 bg-[#fafbfc] rounded-2xl space-y-3">
                    <div className="flex justify-between text-sm font-medium text-gray-600">
                      <span>{formatINR(selectedPackage?.pricePerPerson || experience.price)} x {participants} guests</span>
                      <span className="text-gray-900 font-bold">{formatINR(totalPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium text-gray-600">
                      <span>Platform fee</span>
                      <span className="text-gray-900 font-bold">{formatINR(0)}</span>
                    </div>
                    <div className="pt-3 border-t border-gray-200 mt-3 flex justify-between">
                      <span className="text-base font-bold text-gray-900">Total Price</span>
                      <span className="text-xl font-black text-[#13294B]">{formatINR(totalPrice)}</span>
                    </div>
                  </motion.div>
                )}

                {!participants && (
                  <div className="mt-8 mb-8" />
                )}

                <div className="mt-4">
                  <div className="w-full transform transition-all hover:scale-[1.02]">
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
                  <div className="mt-4 text-center">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Free cancellation up to 24h before
                    </span>
                  </div>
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

          {/* MOBILE FULL SCREEN BOOKING MODAL */}
          <AnimatePresence>
            {showBooking && (
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-0 bg-white z-[70] flex flex-col lg:hidden overflow-y-auto"
              >
                <div className="sticky top-0 bg-white/80 backdrop-blur-md z-10 flex justify-between items-center p-5 border-b border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900">Complete Booking</h3>
                  <button
                    onClick={() => setShowBooking(false)}
                    className="p-2 bg-gray-50 rounded-full text-gray-500 hover:bg-gray-100 transition-colors"
                  >
                    <FaTimes size={16} />
                  </button>
                </div>

                <div className="p-6 flex-1">
                  {/* Price Section */}
                  <div className="mb-8">
                    <div className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Price Starting From</div>
                    <div className="flex items-end gap-3">
                      <span className="text-3xl font-black text-[#327d81]">{formatINR(selectedPackage?.pricePerPerson || experience.price)}</span>
                      <span className="text-gray-500 font-semibold mb-1">/ person</span>
                    </div>
                  </div>

                  {/* Package Selector */}
                  {packages?.length > 0 && (
                    <div className="mb-6">
                      <label className="block text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">Select Package</label>
                      <div className="grid gap-3">
                        {packages.map((pkg) => (
                          <div
                            key={pkg.id}
                            onClick={() => setSelectedPackage(pkg)}
                            className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between ${selectedPackage?.id === pkg.id ? 'border-[#327D81] bg-[#EDFBFB]' : 'border-gray-100 bg-white'}`}
                          >
                            <div>
                              <div className="font-bold text-gray-900 text-base">{pkg.name}</div>
                              <div className="text-xs font-semibold text-gray-500 mt-1">{pkg.duration}</div>
                            </div>
                            <div className="text-right">
                              <div className="font-black text-[#327D81] text-lg">{formatINR(pkg.pricePerPerson)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Date and Guests */}
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Date</label>
                      <div className="relative">
                        <FaCalendarAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-[#327D81]" size={16} />
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={e => setSelectedDate(e.target.value)}
                          min={today}
                          className="w-full h-14 pl-12 pr-4 bg-gray-50 border-2 border-transparent focus:border-[#327D81] rounded-2xl text-sm font-bold text-gray-900 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Guests</label>
                      <div className="relative">
                        <FaUserFriends className="absolute left-4 top-1/2 -translate-y-1/2 text-[#327D81]" size={16} />
                        <input
                          type="number"
                          min={1}
                          max={selectedPackage?.maxParticipants || experience.maxParticipants || 50}
                          value={participants}
                          placeholder="0"
                          onChange={e => {
                            setParticipants(e.target.value);
                            // simple validation logic here
                          }}
                          className="w-full h-14 pl-12 pr-4 bg-gray-50 border-2 border-transparent focus:border-[#327D81] rounded-2xl text-sm font-bold text-gray-900 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Summary */}
                  {participants && (
                    <div className="bg-gray-50 p-5 rounded-3xl mb-8 space-y-4">
                      <div className="flex justify-between text-sm font-semibold text-gray-600">
                        <span>{formatINR(selectedPackage?.pricePerPerson || experience.price)} x {participants} guests</span>
                        <span className="text-gray-900">{formatINR(totalPrice)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-semibold text-gray-600">
                        <span>Platform fee</span>
                        <span className="text-gray-900">{formatINR(0)}</span>
                      </div>
                      <div className="pt-4 border-t border-gray-200 flex justify-between items-center">
                        <span className="text-base font-bold text-gray-900">Total</span>
                        <span className="text-2xl font-black text-[#13294B]">{formatINR(totalPrice)}</span>
                      </div>
                    </div>
                  )}

                  {/* Book Button */}
                  <div className="mt-8 pb-8">
                    <BookingBtn
                      isDisabled={!participants || !selectedDate}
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
                    <p className="text-xs font-semibold text-center mt-4 text-emerald-600 flex items-center justify-center gap-1">
                      <CheckCircle2 size={14} /> Free cancellation up to 24h before
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.main>
      )}
      <Footer />
    </div>
  );
}