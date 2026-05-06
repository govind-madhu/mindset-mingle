'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import DateRangeSelector from '@/components/DateRangeSelector';
import {
  Calendar,
  MapPin,
  Users,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Gift,
  SlidersHorizontal,
} from 'lucide-react';
import { CURRENCY_SYMBOL } from '@/lib/constants';

const ACCENT = '#13294B';
const TEAL = '#327d81';
const PRICE_CAP = 1_00_000;

const FALLBACK_EVENT_IMAGE = '/images/slide item-1.png';

interface EventRecord {
  id: string | number;
  title: string;
  description: string;
  price: number;
  locationName?: string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  images?: string[];
  dateTime: string | null;
  dateRanges?: unknown;
  type: string;
  maxParticipants: number;
  currentParticipants?: number;
  bookedSpots?: number;
  availableSpots?: number;
  status: string;
  host?: { firstName?: string; lastName?: string; name?: string };
  location?: { name?: string };
}

type EventsListFilters = {
  typeFilter: string;
  searchStr: string;
  freeOnly: boolean;
  priceMin: number;
  priceMax: number;
  dateFrom: string;
  dateTo: string;
};

function getEventCoverUrl(event: EventRecord): string {
  const fromThumb = event.thumbnailUrl?.trim();
  if (fromThumb) return fromThumb;
  const firstGallery = Array.isArray(event.images) && event.images[0]?.trim();
  if (firstGallery) return firstGallery;
  const legacy = event.imageUrl?.trim();
  if (legacy) return legacy;
  return FALLBACK_EVENT_IMAGE;
}

function getPrimaryStartMs(event: EventRecord): number | null {
  if (event.dateTime) {
    const t = new Date(event.dateTime).getTime();
    return Number.isFinite(t) ? t : null;
  }
  const dr = event.dateRanges;
  if (!dr || !Array.isArray(dr) || dr.length === 0) return null;
  const first = dr[0] as Record<string, unknown> | string;
  if (typeof first === 'string') {
    const t = new Date(first).getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (first && typeof first === 'object' && first.start) {
    const t = new Date(String(first.start)).getTime();
    return Number.isFinite(t) ? t : null;
  }
  return null;
}

function formatEventDateLabel(ms: number | null): string {
  if (ms == null) return 'Date TBA';
  return new Date(ms).toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(price: number): string {
  if (price === 0) return 'Free';
  return `${CURRENCY_SYMBOL}${Number(price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

type EventsApiPayload = {
  events?: EventRecord[];
  hasMore?: boolean;
  pagination?: { total?: number; hasNext?: boolean; page?: number; limit?: number };
};

function buildQuery(pageNum: number, limit: number, f: EventsListFilters): URLSearchParams {
  const qs = new URLSearchParams({
    page: String(pageNum),
    limit: String(limit),
  });
  if (f.typeFilter !== 'All Types') qs.set('type', f.typeFilter);
  if (f.searchStr.trim()) qs.set('search', f.searchStr.trim());
  if (f.freeOnly) {
    qs.set('freeOnly', '1');
  } else {
    const hasPrice = f.priceMin > 0 || f.priceMax < PRICE_CAP;
    if (hasPrice) {
      if (f.priceMin > 0) qs.set('minPrice', String(f.priceMin));
      if (f.priceMax < PRICE_CAP) qs.set('maxPrice', String(f.priceMax));
    }
  }
  if (f.dateFrom) qs.set('dateFrom', f.dateFrom);
  if (f.dateTo) qs.set('dateTo', f.dateTo);
  return qs;
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeType, setActiveType] = useState('All Types');
  const [typePills, setTypePills] = useState<string[]>(['All Types']);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);
  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(PRICE_CAP);
  const [debouncedPriceMin, setDebouncedPriceMin] = useState(0);
  const [debouncedPriceMax, setDebouncedPriceMax] = useState(PRICE_CAP);
  const [activePriceHandle, setActivePriceHandle] = useState<'min' | 'max'>('max');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filterScrollRef = React.useRef<HTMLDivElement>(null);

  const filters = useMemo<EventsListFilters>(
    () => ({
      typeFilter: activeType,
      searchStr: debouncedSearch,
      freeOnly,
      priceMin: debouncedPriceMin,
      priceMax: debouncedPriceMax,
      dateFrom,
      dateTo,
    }),
    [activeType, debouncedSearch, freeOnly, debouncedPriceMin, debouncedPriceMax, dateFrom, dateTo]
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
        const res = await fetch('/api/events/types');
        const data = await res.json();
        const list = Array.isArray(data.types) ? data.types : [];
        if (!cancelled) setTypePills(['All Types', ...list]);
      } catch {
        if (!cancelled) setTypePills(['All Types']);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const allowed = new Set(typePills);
    if (allowed.size > 1 && !allowed.has(activeType)) setActiveType('All Types');
  }, [typePills, activeType]);

  const fetchPage = useCallback(
    async (pageNum: number, mode: 'replace' | 'append', f: EventsListFilters) => {
      const qs = buildQuery(pageNum, 12, f);
      const response = await fetch(`/api/events?${qs.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch events');
      const data: EventsApiPayload = await response.json();
      const list = Array.isArray(data.events) ? data.events : [];
      const nextHasMore =
        typeof data.hasMore === 'boolean'
          ? data.hasMore
          : Boolean(data.pagination?.hasNext);
      const totalCount = typeof data.pagination?.total === 'number' ? data.pagination.total : list.length;

      if (mode === 'replace') {
        setEvents(list);
        setTotal(totalCount);
      } else {
        setEvents((prev) => {
          const seen = new Set(prev.map((e) => String(e.id)));
          const merged = [...prev];
          for (const e of list) {
            const id = String(e.id);
            if (!seen.has(id)) {
              seen.add(id);
              merged.push(e);
            }
          }
          return merged;
        });
      }
      setHasMore(nextHasMore);
      setPage(pageNum);
      return list.length;
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const isFirst = initialLoading;
      try {
        if (isFirst) setInitialLoading(true);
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
  }, [filters, fetchPage]);

  const loadMoreEvents = async () => {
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

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => {
      const ta = getPrimaryStartMs(a);
      const tb = getPrimaryStartMs(b);
      if (ta == null && tb == null) return 0;
      if (ta == null) return 1;
      if (tb == null) return -1;
      return ta - tb;
    });
  }, [events]);

  const headingText = useMemo(() => {
    const label = activeType === 'All Types' ? 'All events' : activeType;
    const searchBit = debouncedSearch ? ` · “${debouncedSearch}”` : '';
    return `${label}${searchBit} · ${total} listed`;
  }, [activeType, total, debouncedSearch]);

  const hasExtraFilters =
    freeOnly ||
    debouncedPriceMin > 0 ||
    debouncedPriceMax < PRICE_CAP ||
    Boolean(dateFrom || dateTo);

  const resetAllFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setFreeOnly(false);
    setPriceMin(0);
    setPriceMax(PRICE_CAP);
    setDebouncedPriceMin(0);
    setDebouncedPriceMax(PRICE_CAP);
    setDateFrom('');
    setDateTo('');
    setActiveType('All Types');
  };

  const scrollFilters = (dir: 'left' | 'right') => {
    const el = filterScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -200 : 200, behavior: 'smooth' });
  };

  const onPriceMinChange = (v: number) => {
    const next = Math.min(Math.max(0, v), priceMax);
    setPriceMin(next);
  };

  const onPriceMaxChange = (v: number) => {
    const next = Math.max(Math.min(PRICE_CAP, v), priceMin);
    setPriceMax(next);
  };

  if (initialLoading) {
    return (
      <>
        <Navigation />
        <div className="flex min-h-screen flex-col bg-white pt-20">
          <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 h-36 animate-pulse rounded-2xl bg-gray-100" />
            <div className="mb-6 flex gap-2 overflow-hidden">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 w-24 shrink-0 rounded-full bg-gray-200" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-lg">
                  <div className="aspect-[4/3] bg-gray-200" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-3/4 rounded bg-gray-200" />
                    <div className="h-4 w-full rounded bg-gray-200" />
                    <div className="h-4 w-5/6 rounded bg-gray-200" />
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

  const minTrackPct = (priceMin / PRICE_CAP) * 100;
  const maxTrackPct = (priceMax / PRICE_CAP) * 100;

  return (
    <>
      <Navigation />
      <div className="flex min-h-screen flex-col bg-white pt-20">
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-br from-slate-50 via-white to-teal-50/40 shadow-sm shadow-black/[0.04]">
            <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center md:justify-between md:gap-8">
              <div className="min-w-0 md:max-w-md">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: ACCENT }}>
                  Events
                </h1>
                <div className="mt-2 h-1 w-16 rounded-full bg-teal-400" />
              </div>

              <div className="relative w-full shrink-0 md:max-w-md">
                <label htmlFor="events-search" className="sr-only">
                  Search events
                </label>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
                  aria-hidden
                />
                <input
                  id="events-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search events, locations…"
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

            <div className="flex flex-wrap items-center gap-2 border-t border-gray-100/80 bg-white/60 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => scrollFilters('left')}
                className="hidden shrink-0 rounded-full border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 sm:inline-flex"
                aria-label="Scroll filters left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div
                ref={filterScrollRef}
                className="flex min-w-0 flex-1 flex-wrap gap-2 sm:flex-nowrap sm:overflow-x-auto sm:pb-0.5 sm:scrollbar-hide"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {typePills.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setActiveType(type)}
                    disabled={filterLoading}
                    className={`shrink-0 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-all duration-300 ${
                      activeType === type
                        ? 'border-[#13294B] bg-[#13294B] text-white shadow-md'
                        : 'border-transparent bg-gray-100/90 text-gray-700 hover:border-gray-200 hover:bg-gray-100'
                    } ${filterLoading ? 'pointer-events-none opacity-60' : ''}`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => scrollFilters('right')}
                className="hidden shrink-0 rounded-full border border-gray-200 bg-white p-2 text-gray-600 shadow-sm hover:bg-gray-50 sm:inline-flex"
                aria-label="Scroll filters right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Advanced filters */}
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold" style={{ color: ACCENT }}>
                <SlidersHorizontal className="h-4 w-4 text-teal-600" aria-hidden />
                Filters
              </div>
              {hasExtraFilters || searchInput ? (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-teal-700 underline-offset-2 hover:underline"
                >
                  Clear all filters
                </button>
              ) : null}
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-4 lg:col-span-4">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Pricing</span>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/80 px-4 py-3 transition hover:border-teal-200 hover:bg-teal-50/30">
                  <input
                    type="checkbox"
                    checked={freeOnly}
                    onChange={(e) => {
                      setFreeOnly(e.target.checked);
                      if (e.target.checked) {
                        setPriceMin(0);
                        setPriceMax(PRICE_CAP);
                        setDebouncedPriceMin(0);
                        setDebouncedPriceMax(PRICE_CAP);
                      }
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                  />
                  <Gift className="h-5 w-5 shrink-0 text-teal-600" aria-hidden />
                  <span className="text-sm font-semibold text-gray-800">Free events only</span>
                </label>

                <div className={`space-y-3 ${freeOnly ? 'pointer-events-none opacity-40' : ''}`}>
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                    <span>
                      Min {formatPrice(priceMin)}
                    </span>
                    <span>
                      Max {formatPrice(priceMax)}
                    </span>
                  </div>
                  <div className="relative h-8">
                    <div className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gray-200" />
                    <div
                      className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-teal-400/80"
                      style={{
                        left: `${minTrackPct}%`,
                        width: `${Math.max(0, maxTrackPct - minTrackPct)}%`,
                      }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={PRICE_CAP}
                      step={500}
                      value={priceMin}
                      disabled={freeOnly}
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
                      disabled={freeOnly}
                      onPointerDown={() => setActivePriceHandle('max')}
                      onFocus={() => setActivePriceHandle('max')}
                      onChange={(e) => onPriceMaxChange(Number(e.target.value))}
                      className={`price-range-max absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent ${
                        activePriceHandle === 'max' ? 'z-[3]' : 'z-[2]'
                      }`}
                      aria-label="Maximum price"
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-gray-500">
                    Drag both handles on the amount bar (up to {CURRENCY_SYMBOL}
                    {PRICE_CAP.toLocaleString('en-IN')}). Debounced before search.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Event dates
                </span>
                <p className="text-xs text-gray-500">
                  Pick a range on one calendar, then Apply. Filters events whose start falls in the range.
                </p>
                <DateRangeSelector
                  fromDate={dateFrom}
                  toDate={dateTo}
                  onApply={(range: { fromDate: string; toDate: string }) => {
                    setDateFrom(range.fromDate || '');
                    setDateTo(range.toDate || '');
                  }}
                  onClear={() => {
                    setDateFrom('');
                    setDateTo('');
                  }}
                />
              </div>

              <div className="hidden rounded-xl border border-dashed border-gray-200 bg-slate-50/50 p-4 text-xs leading-relaxed text-gray-600 lg:col-span-4 lg:block">
                <p className="font-semibold text-gray-800">How it works</p>
                <ul className="mt-2 list-inside list-disc space-y-1">
                  <li>Free only shows events priced at {CURRENCY_SYMBOL}0.</li>
                  <li>Amount bar filters ticket price (paid events).</li>
                  <li>Date range uses the event start date in your timezone.</li>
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
          ) : sortedEvents.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50/80 py-16 text-center">
              <Calendar className="mx-auto mb-4 h-14 w-14 text-gray-300" aria-hidden />
              <h3 className="text-lg font-semibold text-gray-900">No events match</h3>
              <p className="mt-2 text-gray-500">
                {debouncedSearch
                  ? 'Try different words or clear the search.'
                  : 'Adjust filters or check back soon.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {sortedEvents.map((event) => {
                const startMs = getPrimaryStartMs(event);
                const isPast = startMs != null && startMs < Date.now();
                const cover = getEventCoverUrl(event);
                const loc = event.location?.name || event.locationName || 'Location TBA';
                const spotsLeft =
                  typeof event.availableSpots === 'number'
                    ? event.availableSpots
                    : Math.max(0, event.maxParticipants - (event.bookedSpots ?? 0));

                return (
                  <Link
                    key={String(event.id)}
                    href={`/event/${event.id}`}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl shadow-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/10"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <Image
                        src={cover}
                        alt={event.title}
                        fill
                        className="object-cover transition duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                      <div
                        className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold shadow backdrop-blur-sm"
                        style={{ color: TEAL }}
                      >
                        {formatPrice(event.price)}
                      </div>
                      {event.type ? (
                        <div className="absolute left-3 top-3 max-w-[70%] truncate rounded-full bg-[#13294B]/90 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                          {event.type}
                        </div>
                      ) : null}
                      {isPast ? (
                        <span className="absolute bottom-3 left-3 rounded-full bg-red-500/90 px-2 py-0.5 text-xs font-semibold text-white">
                          Past Event
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2
                        className="mb-2 line-clamp-2 text-lg font-bold text-gray-900 transition group-hover:opacity-90"
                        style={{ color: ACCENT }}
                      >
                        {event.title}
                      </h2>
                      <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-600">
                        {event.description}
                      </p>
                      <div className="mt-auto space-y-2 border-t border-gray-100 pt-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                          <span className="truncate">{formatEventDateLabel(startMs)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                          <span className="truncate">{loc}</span>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold"
                            style={{ color: TEAL }}
                          >
                            <Users className="h-3.5 w-3.5" aria-hidden />
                            {spotsLeft} spots left
                          </span>
                          <span className="text-xs font-medium text-gray-400">View details →</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {hasMore && sortedEvents.length > 0 && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={loadMoreEvents}
                disabled={loadingMore}
                className="inline-flex min-w-[200px] items-center justify-center rounded-xl px-8 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: TEAL }}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
}
