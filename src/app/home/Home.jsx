'use client';
import React from 'react';
import Link from 'next/link';
import EventsCards from '@/components/EventsCards';
import DiscoverPage from '@/components/LandingPage';
import ExperienceCards from '@/components/ExperienceCards';
import CommunitySection from '@/components/BottomPage';
export default function HomePage()
{
  return (
<div style={{backgroundColor:"white",height:"100%"}} >
  <div style={{height:"75%"}}>
      <DiscoverPage />
  </div>
  <div style={{height:"25%"}}>
  <EventsCards />
  <ExperienceCards/>
  <CommunitySection/>
  </div>


</div>
  );
}