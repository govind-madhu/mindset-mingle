'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '@/components/Navigation';
import { Heart, MapPin, Search, Sparkles } from 'lucide-react';
import { getClientAuthUser } from '@/lib/clientAuth';
import { CURRENCY_SYMBOL } from '@/lib/constants';

interface Experience {
  id: string;
  title: string;
  description: string;
  price: number;
  locationName: string;
  image: string;
  avgRating: number;
  duration: string;
  isFeatured?: boolean;
  country?: {
    name: string;
  };
}

export default function ExperiencesPage() {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [activeCountry, setActiveCountry] = useState('All Countries');
  const [searchTerm, setSearchTerm] = useState('');
  const [favorites, setFavorites] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    const fetchExperiences = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/experiences?view=public', { cache: 'no-store' });

        if (!response.ok) {
          throw new Error('Failed to fetch experiences');
        }

        const data = await response.json();
        setExperiences(data.experiences || data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchExperiences();
  }, []);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const authUser = getClientAuthUser();
        if (!authUser) {
          return;
        }

        const res = await fetch('/api/account/saved');
        if (res.ok) {
          const saved = await res.json();
          const favMap: { [key: string]: boolean } = {};
          saved.forEach((exp: any) => {
            favMap[exp.id] = true;
          });
          setFavorites(favMap);
        }
      } catch {
        // ignore
      }
    };

    fetchFavorites();
  }, []);

  const toggleFavorite = async (id: string) => {
    const authUser = getClientAuthUser();
    if (!authUser) {
      window.location.href = '/auth/login';
      return;
    }

    setFavorites((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));

    if (!favorites[id]) {
      await fetch('/api/account/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experienceId: id }),
      });
    } else {
      await fetch('/api/account/saved', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ experienceId: id }),
      });
    }

    try {
      const res = await fetch('/api/account/saved');
      if (res.ok) {
        const saved = await res.json();
        const favMap: { [key: string]: boolean } = {};
        saved.forEach((exp: any) => {
          favMap[exp.id] = true;
        });
        setFavorites(favMap);
      }
    } catch {
      // ignore
    }
  };

  const countries = React.useMemo(() => {
    const countrySet = new Set<string>();
    countrySet.add('All Countries');

    experiences.forEach((exp) => {
      if (exp.country?.name) {
        countrySet.add(exp.country.name);
      }
    });

    return Array.from(countrySet).sort((a, b) => {
      if (a === 'All Countries') return -1;
      if (b === 'All Countries') return 1;
      return a.localeCompare(b);
    });
  }, [experiences]);

  const filteredExperiences = React.useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return experiences.filter((experience) => {
      const matchesCountry =
        activeCountry === 'All Countries' || experience.country?.name === activeCountry;

      const searchableText = [
        experience.title,
        experience.description,
        experience.locationName,
        experience.country?.name || '',
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = !normalizedSearch || searchableText.includes(normalizedSearch);

      return matchesCountry && matchesSearch;
    });
  }, [activeCountry, experiences, searchTerm]);

  const sortedExperiences = React.useMemo(() => {
    return [...filteredExperiences].sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return a.price - b.price;
    });
  }, [filteredExperiences]);

  const headingText =
    activeCountry === 'All Countries'
      ? `All Experiences (${sortedExperiences.length})`
      : `Experiences in ${activeCountry} (${sortedExperiences.length})`;

  if (loading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen overflow-y-auto bg-[#f7f6f2] pt-20">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <section className="mb-8 overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_90px_rgba(19,41,75,0.12)]">
              <div className="grid gap-0 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="relative min-h-[400px] overflow-hidden bg-[#13294b]">
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0c1f39] via-[#13294b] to-[#1e4f67]" />
                  <div className="relative flex h-full items-end p-6 sm:p-8 lg:p-10">
                    <div className="max-w-2xl">
                      <div className="mb-4 h-10 w-44 animate-pulse rounded-full bg-white/15" />
                      <div className="h-16 w-full max-w-[520px] animate-pulse rounded-2xl bg-white/15 sm:h-20" />
                      <div className="mt-5 h-6 w-full max-w-[420px] animate-pulse rounded-xl bg-white/10" />
                      <div className="mt-3 h-6 w-full max-w-[360px] animate-pulse rounded-xl bg-white/10" />
                    </div>
                  </div>
                </div>
                <div className="bg-[#f7f6f2] p-6 sm:p-8 lg:p-10">
                  <div className="h-4 w-40 animate-pulse rounded bg-[#d9e7ea]" />
                  <div className="mt-4 h-10 w-full max-w-[420px] animate-pulse rounded-xl bg-[#d9e7ea]" />
                  <div className="mt-4 h-5 w-full max-w-[420px] animate-pulse rounded-lg bg-[#e8eded]" />
                  <div className="mt-3 h-5 w-full max-w-[360px] animate-pulse rounded-lg bg-[#e8eded]" />
                </div>
              </div>
            </section>

            <div className="mb-8 flex space-x-2 overflow-x-auto">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-9 w-24 animate-pulse rounded-full bg-gray-200" />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white shadow-sm animate-pulse">
                  <div className="h-52 bg-gray-200" />
                  <div className="flex flex-1 flex-col p-4">
                    <div className="h-6 rounded bg-gray-200" />
                    <div className="mt-3 h-4 rounded bg-gray-200" />
                    <div className="mt-2 h-4 w-4/5 rounded bg-gray-200" />
                    <div className="mt-auto pt-4">
                      <div className="h-4 rounded bg-gray-200" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navigation />
        <div className="flex min-h-screen items-center justify-center pt-20">
          <div className="text-red-500">{error}</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="min-h-screen overflow-y-auto bg-[#f7f6f2] pt-20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <section className="mb-8 overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_90px_rgba(19,41,75,0.12)]">
            <div className="grid gap-0 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="relative min-h-[400px]">
                <Image
                  src="/images/pexels-nicole-avagliano-1132392-16354194.jpg"
                  alt="Mindset Mingle experiences backdrop"
                  fill
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#13294b]/92 via-[#13294b]/72 to-transparent" />
                <div className="absolute inset-0 bg-black/20" />
                <div className="relative flex h-full items-end p-6 sm:p-8 lg:p-10">
                  <div className="max-w-2xl text-white">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-4 py-2 text-sm font-medium text-white backdrop-blur">
                      <Sparkles className="h-4 w-4" />
                      Curated experiences
                    </div>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                      Discover experiences with character
                    </h1>
                    <p className="mt-5 max-w-3xl text-lg leading-8 text-white sm:text-xl">
                      Browse thoughtful local experiences, meaningful moments, and places chosen to feel personal, clear, and worth your time.
                    </p>
                  </div>
                </div>
              </div>
              <div className="bg-[#f7f6f2] p-6 sm:p-8 lg:p-10">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#327d81]">Explore experiences</p>
                <h2 className="mt-3 text-3xl font-bold text-[#13294b]">Experiences that feel local, clear, and worth your time</h2>
                <p className="mt-4 text-gray-600">
                  Browse by country, narrow by keyword, and keep the list focused on experiences that feel personal and easy to trust.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#327d81]">Explore</p>
                <h2 className="mt-1 text-xl font-bold text-[#13294b]">{headingText}</h2>
              </div>
              <p className="hidden text-sm text-gray-500 md:block">
                Use the country chips and quick search to narrow the list without losing context.
              </p>
            </div>

            <div className="mb-5">
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by title, place, or mood"
                  className="w-full rounded-full border border-gray-200 bg-[#f7f6f2] py-3 pl-11 pr-4 text-sm text-gray-700 outline-none transition focus:border-[#327d81] focus:bg-white"
                />
              </div>
            </div>

            <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
              {countries.map((country, index) => (
                <button
                  key={country}
                  onClick={() => setActiveCountry(country)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                    activeCountry === country
                      ? 'bg-[#327d81] text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  {country}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {sortedExperiences.map((experience) => (
                <Link key={experience.id} href={`/experiences/${experience.id}`} className="group block h-full">
                  <div className="flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
                    <div className="relative h-52 overflow-hidden">
                      <Image
                        src={experience.image || "/images/pexels-nicole-avagliano-1132392-16354194.jpg"}
                        alt={experience.title}
                        fill
                        className="object-cover transition duration-300 group-hover:scale-105"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/images/pexels-nicole-avagliano-1132392-16354194.jpg";
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          toggleFavorite(experience.id);
                        }}
                        className={`absolute right-3 top-3 rounded-full p-2 shadow-sm backdrop-blur transition ${
                          favorites[experience.id] ? 'bg-rose-500 text-white' : 'bg-white/90 text-gray-500 hover:text-rose-500'
                        }`}
                        aria-label="Save experience"
                      >
                        <Heart className={`h-4 w-4 ${favorites[experience.id] ? 'fill-current' : ''}`} />
                      </button>
                      <div className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-sm font-semibold text-[#327d81] backdrop-blur">
                        {experience.price === 0 ? 'Free' : `${CURRENCY_SYMBOL}${experience.price}`}
                      </div>
                      {experience.isFeatured && (
                        <div className="absolute bottom-3 left-3 rounded-full bg-[#327d81] px-3 py-1 text-xs font-semibold text-white">
                          Featured
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="line-clamp-2 text-lg font-semibold text-[#13294b] transition group-hover:text-[#327d81]">
                        {experience.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-gray-600">
                        {experience.description}
                      </p>

                      <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
                        <MapPin className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{experience.locationName}</span>
                        <span className="rounded-full bg-[#327d81]/10 px-2 py-0.5 text-xs font-semibold text-[#327d81]">
                          {experience.duration}
                        </span>
                      </div>

                      <div className="mt-4 border-t border-gray-100 pt-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Per person</p>
                            <p className="text-lg font-bold text-[#13294b]">
                              {experience.price === 0 ? 'Free' : `${CURRENCY_SYMBOL}${experience.price}`}
                            </p>
                          </div>
                          <div className="rounded-full bg-[#f7fafb] px-3 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#327d81]">
                            {experience.avgRating?.toFixed(1) || 'New'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {sortedExperiences.length === 0 && !loading && (
              <div className="py-12 text-center">
                <div className="mb-4 text-gray-400">
                  <svg className="mx-auto h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="mb-2 text-lg font-medium text-gray-900">No experiences match this view</h3>
                <p className="text-gray-500">Try a different country or clear your search to see the full collection again.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
