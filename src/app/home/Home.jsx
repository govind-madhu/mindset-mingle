'use client';
import React, { useState } from 'react';
import EventsCards from '@/components/EventsCards';
import DiscoverPage from '@/components/LandingPage';
import ExperienceCards from '@/components/ExperienceCards';
import CommunitySection from '@/components/BottomPage';
import Footer from '@/components/Footer';

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("Varkala");

  return (
    <div className="bg-white min-h-screen flex flex-col">
      {/* Top Section */}
      <DiscoverPage onSearch={setSearchQuery} />

      {/* Middle Content */}
      <div className="flex-1">
        <EventsCards searchQuery={searchQuery} />
        <ExperienceCards location={searchQuery} />
        <CommunitySection />
      </div>
      <Footer />
    </div>
  );
}
