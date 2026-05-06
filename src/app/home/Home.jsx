'use client';
import React, { useState, useEffect } from 'react';
import EventsCards from '@/components/EventsCards';
import DiscoverPage from '@/components/LandingPage';
import ExperienceCards from '@/components/ExperienceCards';
import CommunitySection from '@/components/BottomPage';
import Footer from '@/components/Footer';

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("Varkala");

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash !== '#featured-experiences') return;
    requestAnimationFrame(() => {
      document
        .getElementById('featured-experiences')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  return (
    <div className="bg-white min-h-screen flex flex-col">
      {/* Top Section */}
      <DiscoverPage onSearch={setSearchQuery} />

      {/* Middle Content — no flex-1 so extra viewport height isn’t left blank above the footer */}
      <div>
        <EventsCards searchQuery={searchQuery} />
        <ExperienceCards location={searchQuery} />
        <CommunitySection />
      </div>
      <Footer />
    </div>
  );
}
