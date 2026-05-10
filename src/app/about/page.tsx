'use client';

import React from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Shield, Globe, Sparkles, MapPin, Mail, Phone, Clock, ArrowRight, Quote } from 'lucide-react';

const values = [
  {
    icon: Heart,
    title: 'Human connection',
    description: 'Every experience starts with people, not listings. We highlight hosts, not just activities.'
  },
  {
    icon: Shield,
    title: 'Trust first',
    description: 'Clear pricing, honest details, and no hidden steps. What you see is exactly what you get.'
  },
  {
    icon: Globe,
    title: 'Local culture',
    description: 'Built around real places, real communities, and authentic stories - not tourist checklists.'
  },
  {
    icon: Sparkles,
    title: 'Memorable details',
    description: "It's the little things that stay - the view, the conversation, the feeling."
  }
];

const pillars = [
  {
    title: 'Curated discovery',
    text: "We don't list everything - only what's worth your time."
  },
  {
    title: 'Clear booking flow',
    text: "Know what you're booking, who you're meeting, and what to expect - instantly."
  },
  {
    title: 'Brand consistency',
    text: 'From browsing to booking, everything feels simple, familiar, and human.'
  }
];

const journey = [
  {
    year: 'Discover',
    title: 'Find experiences that feel personal, not mass-made.',
    description: 'Browse moments that feel grounded in the place, the people, and the culture.'
  },
  {
    year: 'Connect',
    title: 'Learn about the host, the story, and what makes it unique.',
    description: 'Every listing should feel like an invitation, not just another card in a grid.'
  },
  {
    year: 'Book',
    title: 'Quick, clear, and secure - no confusion.',
    description: 'Guests should always know what happens next, and why.'
  },
  {
    year: 'Experience',
    title: 'Show up, connect, and create memories that last.',
    description: 'The point is not the booking. It is the feeling you take home.'
  }
];

export default function AboutPage() {
  return (
    <>
      <Navigation />
      <div className="min-h-screen overflow-y-auto bg-[#f7f6f2] pt-20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <section className="overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_90px_rgba(19,41,75,0.12)]">
            <div className="grid gap-0 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex items-center bg-[#f7f6f2] p-8 sm:p-10 lg:p-12">
                <div className="max-w-2xl">
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#13294b]/10 bg-white px-4 py-2 text-sm font-medium text-[#13294b] shadow-sm">
                    <Sparkles className="h-4 w-4 text-[#327d81]" />
                    About Mindset Mingle
                  </div>
                  <h1 className="max-w-xl text-4xl font-bold tracking-tight text-[#13294b] text-balance sm:text-5xl lg:text-6xl">
                    Discover experiences you don&apos;t just visit - you live.
                  </h1>
                  <p className="mt-5 max-w-xl text-lg leading-8 text-gray-600 sm:text-xl">
                    From hidden beaches to local stories, Mindset Mingle connects you with real people, real culture,
                    and moments you won&apos;t find on Google.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-2 rounded-full bg-[#13294b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f223f]"
                    >
                      Talk to us
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/events"
                      className="inline-flex items-center gap-2 rounded-full border border-[#13294b]/10 bg-white px-5 py-3 text-sm font-semibold text-[#13294b] transition hover:bg-[#f1f4f7]"
                    >
                      Explore events
                    </Link>
                    <Link
                      href="/experiences"
                      className="inline-flex items-center gap-2 rounded-full border border-[#13294b]/10 bg-white px-5 py-3 text-sm font-semibold text-[#13294b] transition hover:bg-[#f1f4f7]"
                    >
                      Explore experiences
                    </Link>
                  </div>
                </div>
              </div>
              <div className="relative min-h-[420px]">
                <Image
                  src="/images/best-tourist-attractions-goa.jpg"
                  alt="Mindset Mingle travel experience backdrop"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </section>

          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Focus', value: 'Real experiences, hosted by real people.' },
              { label: 'Style', value: 'Simple, warm, and intentional - never cluttered.' },
              { label: 'Tone', value: 'Human, honest, and welcoming.' },
              { label: 'Promise', value: 'Easy booking. No confusion. No surprises.' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">{item.label}</p>
                <p className="mt-2 text-base font-semibold text-[#13294b]">{item.value}</p>
              </div>
            ))}
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">Why we exist</p>
              <h2 className="mt-3 text-3xl font-bold text-[#13294b]">Travel shouldn&apos;t feel planned. It should feel discovered.</h2>
              <div className="mt-6 space-y-4 text-base leading-8 text-gray-600">
                <p>
                  Most travel platforms show you places. We connect you to people, stories, and moments that make a place unforgettable.
                </p>
                <p>
                  Mindset Mingle exists to bring back the human side of travel - where every experience feels personal, not packaged.
                </p>
                <p>
                  We are building a connection platform powered by local experiences, not just another travel listing site.
                </p>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {pillars.map((pillar) => (
                  <div key={pillar.title} className="rounded-2xl bg-[#f7fafb] p-4">
                    <h3 className="text-sm font-semibold text-[#13294b]">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-gray-600">{pillar.text}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 rounded-2xl border border-teal-100 bg-[#f8fbfb] p-5">
                <Quote className="h-6 w-6 text-[#327d81]" />
                <p className="mt-3 text-base leading-7 text-gray-700">
                  Good travel design should remove friction and leave room for anticipation.
                </p>
              </div>
            </div>

            <div className="rounded-[2rem] bg-[#13294b] p-8 text-white shadow-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/70">How we think</p>
              <div className="mt-6 space-y-5">
                {values.map((value) => (
                  <div key={value.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                    <div className="flex items-start gap-4">
                      <div className="rounded-2xl bg-white/10 p-3">
                        <value.icon className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{value.title}</h3>
                        <p className="mt-2 text-sm leading-7 text-white/75">{value.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-8 rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">How it works</p>
              <h2 className="mt-3 text-3xl font-bold text-[#13294b]">A clear flow from discovery to experience</h2>
              <p className="mt-4 text-gray-600">
                Short, simple, and built to read well on mobile without dragging the page down.
              </p>
            </div>
            <div className="mt-8 hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
              {journey.map((step, index) => (
                <div key={step.title} className="rounded-2xl bg-[#f7f6f2] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">{step.year}</span>
                    <span className="text-xs text-gray-400">0{index + 1}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#13294b]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-gray-600">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8 grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
            <div className="rounded-[2rem] bg-[#f7fafb] p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">Contact</p>
              <h2 className="mt-3 text-3xl font-bold text-[#13294b]">Let&apos;s make something memorable.</h2>
              <p className="mt-4 text-gray-600">
                Have a question, an idea, or want to host an experience? We&apos;re always open to conversations.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-[#327d81] p-3 text-white">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#13294b]">Location</p>
                    <p className="text-sm text-gray-600">Trivandrum, Kerala, India</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-[#327d81] p-3 text-white">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#13294b]">Email</p>
                    <p className="text-sm text-gray-600">mindsetmingle@gmail.com</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-[#327d81] p-3 text-white">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#13294b]">Phone</p>
                    <p className="text-sm text-gray-600">+91 80756 43571</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-[#327d81] p-3 text-white">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#13294b]">Hours</p>
                    <p className="text-sm text-gray-600">Mon-Fri: 8AM-6PM IST</p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link href="/contact" className="inline-flex items-center gap-2 rounded-full bg-[#327d81] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2a6a6d]">
                  Go to Contact
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-[2rem] bg-[#13294b] text-white shadow-xl">
              <div className="p-8">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/70">Brand note</p>
                <h2 className="mt-3 text-3xl font-bold">Built for real experiences. Not perfect ones.</h2>
                <p className="mt-4 leading-8 text-white/80">
                  Mindset Mingle isn&apos;t about polished travel - it&apos;s about meaningful moments.
                  Every update we make is to keep things simple, human, and closer to real life.
                </p>
              </div>
              <div className="relative h-[380px]">
                <Image
                  src="/images/image-processing20230424-2-2vpf98.jpg"
                  alt="Mindset Mingle local travel backdrop"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
      <Footer />
    </>
  );
}
