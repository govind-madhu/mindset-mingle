'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '../components/Navigation';
import ExperienceCards from '../components/ExperienceCards';
import EventsCards from '../components/EventsCards';
import DiscoverPage from '../components/LandingPage';
import HomePage from '../app/home/Home';
import Footer from '@/components/Footer';

export default function Home() {
  return (
    <main className="min-h-screen" style={{ backgroundColor: 'white' }}>
      <Navigation />
      <HomePage />
      {/* <HomeExplorePage/> */}
      {/* <ExperienceDetailPage/> */}
      {/* <EventDetailPage/> */}
      {/* <DiscoverPage /> */}
      {/* <HeroSection /> */}
      {/* <EventsCards /> */}
      {/* <QuickStats /> */}
      {/* <ExperienceCards /> */}
      {/* <ChooseCountry /> */}
      {/* <FeaturedExperiences /> */}
      {/* <UpcomingEvents /> */}
      {/* <BecomeHost /> */}
      <Footer />
    </main>

  );
}