'use client';

import React from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import {
  Heart,
  Globe,
  Shield,
  Award,
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowRight,
  Sparkles,
  Instagram,
  Facebook,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function AboutPage() {
  const values = [
    {
      icon: Heart,
      title: 'Authenticity',
      description:
        'Genuine local experiences that connect travelers with real communities—not packaged photo ops.',
    },
    {
      icon: Shield,
      title: 'Trust & safety',
      description:
        'Every experience is vetted so quality and peace of mind stay at the center of what we do.',
    },
    {
      icon: Globe,
      title: 'Cultural exchange',
      description:
        'We celebrate meaningful exchange: curiosity, respect, and stories that travel both ways.',
    },
    {
      icon: Award,
      title: 'Excellence',
      description:
        'We obsess over the details—hosts, pacing, and support—so your day out feels effortless.',
    },
  ];

  const stats = [
    { number: '500+', label: 'Curated experiences' },
    { number: '50+', label: 'Places we love' },
    { number: '10K+', label: 'Travelers hosted' },
    { number: '200+', label: 'Local partners' },
  ];

  const team = [
    {
      name: 'Sarah Johnson',
      role: 'Founder & CEO',
      image:
        'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400&h=400&fit=crop&crop=face',
      bio: 'Former travel storyteller with 15+ years in sustainable, community-first tourism.',
    },
    {
      name: 'Michael Chen',
      role: 'Head of operations',
      image:
        'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
      bio: 'Logistics and partner success—making complex trips feel simple on the ground.',
    },
    {
      name: 'Emma Rodriguez',
      role: 'Creative director',
      image:
        'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face',
      bio: 'Art direction meets narrative: every experience should feel unmistakably human.',
    },
  ];

  const contactChannels = [
    {
      icon: Phone,
      title: 'Call',
      detail: '+91 80756 43571',
      hint: 'Mon–Fri · 8 AM – 6 PM IST',
      href: 'tel:+918075643571',
    },
    {
      icon: Mail,
      title: 'Email',
      detail: 'mindsetmingle@gmail.com',
      hint: 'We reply within 24 hours',
      href: 'mailto:mindsetmingle@gmail.com',
    },
    {
      icon: Instagram,
      title: 'Instagram',
      detail: '@mindset_mingle',
      hint: 'Stories & new drops',
      href: 'https://www.instagram.com/mindset_mingle?igsh=eWdsZzRpbmNwbzlm',
      external: true,
    },
    {
      icon: Facebook,
      title: 'Facebook',
      detail: 'Mindset Mingle',
      hint: 'Community updates',
      href: 'https://www.facebook.com/share/17HmxVZ5PA/',
      external: true,
    },
  ];

  return (
    <>
      <Navigation />
      <div className="min-h-screen pt-20">
        {/* Hero */}
        <section className="relative mx-4 mt-3 overflow-hidden rounded-3xl md:mx-6 lg:mx-auto lg:max-w-7xl">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/images/home_bg.png')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0b1424]/90 via-[#13294b]/85 to-[#1a4d52]/80" />
          <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-[#327d81]/25 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 top-8 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

          <div className="relative z-10 px-6 py-16 md:px-14 md:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-teal-200/95 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Our story
              </p>
              <h1 className="text-balance text-4xl font-bold tracking-tight text-white md:text-5xl lg:text-6xl">
                We help curious people{' '}
                <span className="bg-gradient-to-r from-teal-200 to-white bg-clip-text text-transparent">
                  mingle with place
                </span>
                —authentically.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-slate-200/90 md:text-lg">
                Mindset Mingle is a community for travelers who want more than a checklist: real hosts,
                local rhythm, and experiences that feel personal—without sacrificing trust.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
                <Link
                  href="/experiences"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#13294b] shadow-lg shadow-black/20 transition hover:bg-slate-100 sm:w-auto"
                >
                  Browse experiences
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/10 sm:w-auto"
                >
                  Talk to us
                </Link>
              </div>
              <p className="mt-8 text-sm text-slate-300/80">Since 2020 · Built with hosts, for travelers</p>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-20 px-4 pb-24 pt-16 sm:px-6 lg:px-8 lg:space-y-28 lg:pt-24">
          {/* Stats */}
          <section aria-label="Highlights">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#13294b] to-[#327d81] opacity-90 transition group-hover:opacity-100" />
                  <div className="text-3xl font-bold tracking-tight text-[#13294b] md:text-4xl">{stat.number}</div>
                  <div className="mt-2 text-sm font-medium text-slate-600">{stat.label}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Story */}
          <section className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="order-2 lg:order-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">Why we exist</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight text-[#13294b] md:text-4xl">
                Travel is better when it feels like a conversation—not a transaction.
              </h2>
              <div className="mt-6 space-y-4 text-pretty text-slate-600 leading-relaxed">
                <p>
                  Mindset Mingle started with a simple belief: the best moments happen when you meet people
                  where they are—markets at dawn, surf at golden hour, quiet trails with someone who knows
                  the story of the land.
                </p>
                <p>
                  What began as a small, hand-picked set of experiences grew into a network of hosts and
                  partners who care about craft, culture, and care. We are here to make those connections
                  easier to find—and easier to trust.
                </p>
              </div>
              <ul className="mt-8 space-y-3 text-sm text-slate-700">
                {[
                  'Host-first operations: clear expectations, fair pricing, real support.',
                  'Traveler clarity: what to expect, what to bring, and what makes it special.',
                  'Sustainability by default: respect for communities and the places we visit.',
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#327d81]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="order-1 lg:order-2">
              <div className="relative">
                <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-[#13294b]/10 to-[#327d81]/15 blur-2xl" />
                <div className="relative overflow-hidden rounded-[1.75rem] border border-slate-200/80 shadow-2xl shadow-slate-900/10 ring-1 ring-black/5">
                  <Image
                    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&h=800&fit=crop"
                    alt="Collaborative team planning an experience"
                    width={800}
                    height={800}
                    className="aspect-square w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1424]/75 to-transparent p-6 pt-20">
                    <p className="text-sm font-medium text-white/95">
                      “We design for the in-between moments—the ones you still talk about years later.”
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Mission + values */}
          <section className="rounded-3xl border border-slate-200/80 bg-white/70 p-8 shadow-sm backdrop-blur-md md:p-12 lg:p-14">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">Mission</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight text-[#13294b] md:text-4xl">
                Make meaningful travel effortless to discover—and delightful to remember.
              </h2>
              <p className="mt-5 text-pretty text-slate-600 leading-relaxed">
                We connect curious travelers with hosts who love what they do, while keeping safety,
                clarity, and respect for local life at the center of every itinerary.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:gap-6">
              {values.map((value) => (
                <div
                  key={value.title}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/70 bg-gradient-to-br from-white to-slate-50/80 p-6 transition hover:border-[#327d81]/35 hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#13294b] text-white shadow-lg shadow-[#13294b]/25 transition group-hover:scale-[1.02]">
                      <value.icon className="h-6 w-6" aria-hidden />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-[#13294b]">{value.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{value.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Team */}
          <section>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">People</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight text-[#13294b] md:text-4xl">
                The team behind the mingle
              </h2>
              <p className="mt-5 text-pretty text-slate-600">
                Operators, creatives, and experience obsessives united by one goal: hospitality that feels
                human on both sides of the booking.
              </p>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {team.map((member) => (
                <article
                  key={member.name}
                  className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={member.image}
                      alt={member.name}
                      width={400}
                      height={500}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1424]/70 via-transparent to-transparent opacity-80 transition group-hover:opacity-90" />
                    <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                      <h3 className="text-lg font-semibold">{member.name}</h3>
                      <p className="text-sm text-teal-100">{member.role}</p>
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="text-sm leading-relaxed text-slate-600">{member.bio}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Connect */}
          <section className="grid gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">Connect</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight text-[#13294b] md:text-4xl">
                Say hello—whether you are booking, hosting, or just curious.
              </h2>
              <p className="mt-4 text-pretty text-slate-600 leading-relaxed">
                For detailed questions, partnerships, or custom requests, our contact page is the fastest
                path to the right person on the team.
              </p>
              <Link
                href="/contact"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#13294b] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#13294b]/25 transition hover:bg-[#1a3a6b]"
              >
                Go to contact
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <div className="mt-10 flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#327d81]" aria-hidden />
                <div>
                  <p className="font-semibold text-[#13294b]">Studio</p>
                  <p className="mt-1 leading-relaxed">
                    We work with hosts across regions. For mail and visits, reach out and we will share the
                    right address for your request.
                  </p>
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {contactChannels.map((ch) => {
                const Icon = ch.icon;
                const inner = (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#13294b] text-white shadow-md shadow-[#13294b]/20">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{ch.title}</p>
                      <p className="mt-1 font-semibold text-[#13294b]">{ch.detail}</p>
                      <p className="mt-1 text-sm text-slate-600">{ch.hint}</p>
                    </div>
                    <ArrowRight className="absolute right-5 top-5 h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#327d81]" aria-hidden />
                  </>
                );
                const className =
                  'group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#327d81]/30 hover:shadow-md';
                if (ch.external) {
                  return (
                    <a
                      key={ch.title}
                      href={ch.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                    >
                      {inner}
                    </a>
                  );
                }
                return (
                  <a key={ch.title} href={ch.href} className={className}>
                    {inner}
                  </a>
                );
              })}
              <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300/90 bg-slate-50/50 p-5 sm:col-span-2">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#327d81]" aria-hidden />
                <div>
                  <p className="font-semibold text-[#13294b]">Hours</p>
                  <p className="mt-1 text-sm text-slate-600">Mon–Fri · 8 AM – 6 PM IST</p>
                </div>
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#13294b] via-[#1a3d6e] to-[#327d81] px-8 py-14 text-center text-white shadow-xl shadow-slate-900/15 md:px-16 md:py-16">
            <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -right-10 bottom-0 h-48 w-48 rounded-full bg-teal-300/20 blur-3xl" />
            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">
                Ready for your next memory?
              </h2>
              <p className="mt-4 text-pretty text-base text-slate-100/90 md:text-lg">
                Explore curated experiences—or partner with us to share your craft with travelers who truly
                show up.
              </p>
              <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:justify-center">
                <Link
                  href="/experiences"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-[#13294b] shadow-lg shadow-black/15 transition hover:bg-slate-100"
                >
                  Explore experiences
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/partner"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/35 bg-white/10 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
                >
                  Become a partner
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
      <Footer />
    </>
  );
}
