'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import {
  MapPin,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { CURRENCY_SYMBOL } from '@/lib/constants';

const ACCENT = '#13294B';
const TEAL = '#327d81';
const PRICE_CAP = 1_00_000;
const PAGE_SIZE = 12;
const FALLBACK_IMAGE = '/images/experiences/placeholder.jpg';

type ExperienceRecord = {
  id: string;
  title: string;
  description: string;
  price: number;
  image?: string;
  category?: string[] | string;
  isFeatured?: boolean;
  rating?: number;
  reviewCount?: number;
  location?: { id: string; name: string } | null;
  country?: { id: string; name: string } | null;
};

type ExperiencesApiPayload = {
  experiences?: ExperienceRecord[];
  total?: number;
  totalPages?: number;
  hasMore?: boolean;
};

type ExperienceFilters = {
  category: string;
  location: string;
  search: string;
  priceMin: number;
  priceMax: number;
};

function normalizeCategoryList(exp: ExperienceRecord): string[] {
  if (Array.isArray(exp.category)) return exp.category.filter(Boolean);
  if (typeof exp.category === 'string' && exp.category.trim()) return [exp.category.trim()];
  return [];
}

function formatPrice(price: number): string {
  if (price === 0) return 'Free';
  return `${CURRENCY_SYMBOL}${Number(price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function getImage(exp: ExperienceRecord): string {
  const image = exp.image?.trim();
  return image || FALLBACK_IMAGE;
}

function buildQuery(page: number, limit: number, f: ExperienceFilters): URLSearchParams {
  const qs = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (f.category !== 'All') qs.set('category', f.category);
  if (f.location !== 'All Locations') qs.set('location', f.location);
  if (f.search.trim()) qs.set('search', f.search.trim());

  if (f.priceMin > 0) qs.set('minPrice', String(f.priceMin));
  if (f.priceMax < PRICE_CAP) qs.set('maxPrice', String(f.priceMax));

  return qs;
}

export default function ExperiencesPage() {
  const [experiences, setExperiences] = useState<ExperienceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [activeCategory, setActiveCategory] = useState('All');
  const [activeLocation, setActiveLocation] = useState('All Locations');
  const [categoryPills, setCategoryPills] = useState<string[]>(['All']);
  const [locationPills, setLocationPills] = useState<string[]>(['All Locations']);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(PRICE_CAP);
  const [debouncedPriceMin, setDebouncedPriceMin] = useState(0);
  const [debouncedPriceMax, setDebouncedPriceMax] = useState(PRICE_CAP);
  const [activePriceHandle, setActivePriceHandle] = useState<'min' | 'max'>('max');

  const categoryScrollRef = React.useRef<HTMLDivElement>(null);
  const locationScrollRef = React.useRef<HTMLDivElement>(null);

  const filters = useMemo<ExperienceFilters>(
    () => ({
      category: activeCategory,
      location: activeLocation,
      search: debouncedSearch,
      priceMin: debouncedPriceMin,
      priceMax: debouncedPriceMax,
    }),
    [activeCategory, activeLocation, debouncedSearch, debouncedPriceMin, debouncedPriceMax]
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedPriceMin(priceMin);
      setDebouncedPriceMax(priceMax);
    }, 350);
    return () => clearTimeout(t);
  }, [priceMin, priceMax]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [expRes, locRes] = await Promise.all([
          fetch('/api/experiences/cards?page=1&limit=200'),
          fetch('/api/locations'),
        ]);

        if (expRes.ok) {
          const data: ExperiencesApiPayload = await expRes.json();
          const list = Array.isArray(data.experiences) ? data.experiences : [];
          const categories = new Set<string>();
          for (const exp of list) {
            for (const c of normalizeCategoryList(exp)) categories.add(c);
          }
          if (!cancelled) setCategoryPills(['All', ...Array.from(categories)]);
        }

        if (locRes.ok) {
          const locations = await locRes.json();
          const names = Array.isArray(locations)
            ? locations.map((l: { name?: string }) => l?.name).filter((name: unknown): name is string => Boolean(name))
            : [];
          if (!cancelled) setLocationPills(['All Locations', ...names]);
        }
      } catch {
        if (!cancelled) {
          setCategoryPills(['All']);
          setLocationPills(['All Locations']);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchPage = useCallback(
    async (pageNum: number, mode: 'replace' | 'append', f: ExperienceFilters) => {
      const qs = buildQuery(pageNum, PAGE_SIZE, f);
      const response = await fetch(`/api/experiences/cards?${qs.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch experiences');

      const data: ExperiencesApiPayload = await response.json();
      const list = Array.isArray(data.experiences) ? data.experiences : [];
      const totalCount = typeof data.total === 'number' ? data.total : list.length;
      const nextHasMore = typeof data.hasMore === 'boolean' ? data.hasMore : pageNum * PAGE_SIZE < totalCount;

      if (mode === 'replace') {
        setExperiences(list);
        setTotal(totalCount);
      } else {
        setExperiences((prev) => {
          const seen = new Set(prev.map((e) => e.id));
          const merged = [...prev];
          for (const item of list) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });
      }
      setPage(pageNum);
      setHasMore(nextHasMore);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const firstLoad = initialLoading;
      try {
        if (firstLoad) setInitialLoading(true);
        else setFilterLoading(true);
        setError('');
        await fetchPage(1, 'replace', filters);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Something went wrong');
        }
      } finally {
        if (!cancelled) {
          setInitialLoading(false);
          setFilterLoading(false);
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [filters, fetchPage, initialLoading]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      await fetchPage(page + 1, 'append', filters);
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const hasExtraFilters = debouncedPriceMin > 0 || debouncedPriceMax < PRICE_CAP;

  const resetAllFilters = () => {
    setActiveCategory('All');
    setActiveLocation('All Locations');
    setSearchInput('');
    setDebouncedSearch('');
    setPriceMin(0);
    setPriceMax(PRICE_CAP);
    setDebouncedPriceMin(0);
    setDebouncedPriceMax(PRICE_CAP);
  };

  const scrollFilters = (ref: React.RefObject<HTMLDivElement | null>, dir: 'left' | 'right') => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -220 : 220, behavior: 'smooth' });
  };

  const onPriceMinChange = (v: number) => setPriceMin(Math.min(Math.max(0, v), priceMax));
  const onPriceMaxChange = (v: number) => setPriceMax(Math.max(Math.min(PRICE_CAP, v), priceMin));

  const minTrackPct = (priceMin / PRICE_CAP) * 100;
  const maxTrackPct = (priceMax / PRICE_CAP) * 100;
  const headingText = `Experiences · ${total} listed${debouncedSearch ? ` · "${debouncedSearch}"` : ''}`;

  if (initialLoading) {
    return (
      <>
        <Navigation />
        <div className="flex min-h-screen flex-col bg-white pt-20">
          <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 h-36 animate-pulse rounded-2xl bg-gray-100" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-lg">
                  <div className="aspect-[4/3] bg-gray-200" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-3/4 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-200" />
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
        <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 pt-24">
          <p className="text-center text-red-600">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            style={{ backgroundColor: TEAL }}
          >
            Retry
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="flex min-h-screen flex-col bg-white pt-20">
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-br from-slate-50 via-white to-teal-50/40 shadow-sm shadow-black/[0.04]">
            <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center md:justify-between md:gap-8">
              <div className="min-w-0 md:max-w-md">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: ACCENT }}>
                  Experiences
                </h1>
                <div className="mt-2 h-1 w-16 rounded-full bg-teal-400" />
                <p className="mt-3 text-sm leading-relaxed text-gray-600">{headingText}</p>
              </div>
              <div className="relative w-full shrink-0 md:max-w-md">
                <label htmlFor="experience-search" className="sr-only">
                  Search experiences
                </label>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" aria-hidden />
                <input
                  id="experience-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search experiences, locations..."
                  autoComplete="off"
                  className="w-full rounded-full border border-gray-200 bg-white py-3 pl-12 pr-11 text-sm text-gray-900 shadow-inner shadow-black/[0.03] outline-none ring-0 transition placeholder:text-gray-400 focus:border-teal-300 focus:ring-2 focus:ring-teal-500/25"
                />
                {searchInput ? (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>

            <div className="space-y-4 border-t border-gray-100/80 bg-white/60 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => scrollFilters(categoryScrollRef, 'left')} className="hidden shrink-0 rounded-full border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 sm:inline-flex" aria-label="Scroll categories left"><ChevronLeft className="h-4 w-4" /></button>
                <div ref={categoryScrollRef} className="flex min-w-0 flex-1 flex-wrap gap-2 sm:flex-nowrap sm:overflow-x-auto sm:pb-0.5 sm:scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {categoryPills.map((category) => (
                    <button key={category} type="button" onClick={() => setActiveCategory(category)} disabled={filterLoading} className={`shrink-0 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-all duration-300 ${activeCategory === category ? 'border-[#13294B] bg-[#13294B] text-white shadow-md' : 'border-transparent bg-gray-100/90 text-gray-700 hover:border-gray-200 hover:bg-gray-100'} ${filterLoading ? 'pointer-events-none opacity-60' : ''}`}>{category}</button>
                  ))}
                </div>
                <button type="button" onClick={() => scrollFilters(categoryScrollRef, 'right')} className="hidden shrink-0 rounded-full border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 sm:inline-flex" aria-label="Scroll categories right"><ChevronRight className="h-4 w-4" /></button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => scrollFilters(locationScrollRef, 'left')} className="hidden shrink-0 rounded-full border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 sm:inline-flex" aria-label="Scroll locations left"><ChevronLeft className="h-4 w-4" /></button>
                <div ref={locationScrollRef} className="flex min-w-0 flex-1 flex-wrap gap-2 sm:flex-nowrap sm:overflow-x-auto sm:pb-0.5 sm:scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {locationPills.map((location) => (
                    <button key={location} type="button" onClick={() => setActiveLocation(location)} disabled={filterLoading} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300 ${activeLocation === location ? 'border-teal-600 bg-teal-50 text-teal-700 shadow-sm' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'} ${filterLoading ? 'pointer-events-none opacity-60' : ''}`}>{location}</button>
                  ))}
                </div>
                <button type="button" onClick={() => scrollFilters(locationScrollRef, 'right')} className="hidden shrink-0 rounded-full border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 sm:inline-flex" aria-label="Scroll locations right"><ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          </div>

          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold" style={{ color: ACCENT }}>
                <SlidersHorizontal className="h-4 w-4 text-teal-600" aria-hidden />
                Filters
              </div>
              {hasExtraFilters || searchInput ? (
                <button type="button" onClick={resetAllFilters} className="text-xs font-semibold text-teal-700 underline-offset-2 hover:underline">
                  Clear all filters
                </button>
              ) : null}
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-4 lg:col-span-8">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Pricing</span>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                    <span>Min {formatPrice(priceMin)}</span>
                    <span>Max {formatPrice(priceMax)}</span>
                  </div>
                  <div className="relative h-8">
                    <div className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gray-200" />
                    <div className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-teal-400/80" style={{ left: `${minTrackPct}%`, width: `${Math.max(0, maxTrackPct - minTrackPct)}%` }} />
                    <input
                      type="range"
                      min={0}
                      max={PRICE_CAP}
                      step={500}
                      value={priceMin}
                      onPointerDown={() => setActivePriceHandle('min')}
                      onFocus={() => setActivePriceHandle('min')}
                      onChange={(e) => onPriceMinChange(Number(e.target.value))}
                      className={`price-range-min absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent ${
                        activePriceHandle === 'min' ? 'z-[3]' : 'z-[2]'
                      }`}
                      aria-label="Minimum price"
                    />
                    <input
                      type="range"
                      min={0}
                      max={PRICE_CAP}
                      step={500}
                      value={priceMax}
                      onPointerDown={() => setActivePriceHandle('max')}
                      onFocus={() => setActivePriceHandle('max')}
                      onChange={(e) => onPriceMaxChange(Number(e.target.value))}
                      className={`price-range-max absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent ${
                        activePriceHandle === 'max' ? 'z-[3]' : 'z-[2]'
                      }`}
                      aria-label="Maximum price"
                    />
                  </div>
                </div>
              </div>

              <div className="hidden rounded-xl border border-dashed border-gray-200 bg-slate-50/50 p-4 text-xs leading-relaxed text-gray-600 lg:col-span-4 lg:block">
                <p className="font-semibold text-gray-800">How it works</p>
                <ul className="mt-2 list-inside list-disc space-y-1">
                  <li>Search works across title, description, location and country.</li>
                  <li>Category and location chips narrow results instantly.</li>
                  <li>Amount bar filters from {CURRENCY_SYMBOL}0 up to {CURRENCY_SYMBOL}{PRICE_CAP.toLocaleString('en-IN')}.</li>
                </ul>
              </div>
            </div>
          </section>

          {filterLoading ? (
            <div className="grid grid-cols-1 gap-6 opacity-70 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse overflow-hidden rounded-3xl border border-gray-100 bg-white">
                  <div className="aspect-[4/3] bg-gray-200" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-2/3 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : experiences.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50/80 py-16 text-center">
              <MapPin className="mx-auto mb-4 h-14 w-14 text-gray-300" aria-hidden />
              <h3 className="text-lg font-semibold text-gray-900">No experiences match</h3>
              <p className="mt-2 text-gray-500">Try changing filters or clearing search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {experiences.map((exp) => (
                <Link key={exp.id} href={`/experiences/${exp.id}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10">
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <Image src={getImage(exp)} alt={exp.title} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                    <div className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold shadow backdrop-blur-sm" style={{ color: TEAL }}>
                      {formatPrice(exp.price)}
                    </div>
                    {exp.isFeatured ? (
                      <span className="absolute left-3 top-3 rounded-full bg-[#13294B]/90 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                        Featured
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="mb-2 line-clamp-2 text-lg font-bold text-gray-900 transition group-hover:opacity-90" style={{ color: ACCENT }}>
                      {exp.title}
                    </h2>
                    <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600">{exp.description}</p>
                    <div className="mt-auto space-y-2 border-t border-gray-100 pt-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                        <span className="truncate">
                          {exp.location?.name || 'Location TBA'}
                          {exp.country?.name ? `, ${exp.country.name}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold" style={{ color: TEAL }}>
                          <Star className="h-3.5 w-3.5" aria-hidden />
                          {Number(exp.rating || 0).toFixed(1)} ({exp.reviewCount || 0})
                        </span>
                        <span className="text-xs font-medium text-gray-400">View details →</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {hasMore && experiences.length > 0 ? (
            <div className="mt-12 text-center">
              <button type="button" onClick={loadMore} disabled={loadingMore} className="inline-flex min-w-[200px] items-center justify-center rounded-xl px-8 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50" style={{ backgroundColor: TEAL }}>
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          ) : null}
        </main>
        <Footer />
      </div>
    </>
  );
}
