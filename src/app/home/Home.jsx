'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import EventsCards from '@/components/EventsCards';
import DiscoverPage from '@/components/LandingPage';
import ExperienceCards from '@/components/ExperienceCards';
import CommunitySection from '@/components/BottomPage';
export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  return (
    <div style={{ backgroundColor: "white", height: "100%" }} >
      <div style={{ height: "75%" }}>
        <DiscoverPage onSearch={setSearchQuery} />
      </div>
      <div style={{ height: "25%" }}>
        <EventsCards searchQuery={searchQuery} />
        <ExperienceCards />
        <CommunitySection />
      </div>


    </div>
  );
}