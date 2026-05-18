import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, MapPin, Star, UserRound } from 'lucide-react';
import prisma from '@/lib/prisma';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { CURRENCY_SYMBOL } from '@/lib/constants';

export const dynamic = 'force-dynamic';

function hostName(host: { firstName?: string | null; lastName?: string | null; name?: string | null; email?: string | null }) {
  return `${host.firstName || ''} ${host.lastName || ''}`.trim() || host.name || host.email?.split('@')[0] || 'Mindset Mingle Host';
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'MM';
}

function averageRating(reviews: { rating: number }[]) {
  if (!reviews.length) return 0;
  return reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length;
}

function currency(amount?: number | null) {
  return `${CURRENCY_SYMBOL}${Number(amount || 0).toLocaleString('en-IN')}`;
}

type ListingCardProps = {
  href: string;
  title: string;
  location?: string | null;
  price?: number | null;
  image?: string | null;
  type: string;
  rating: number;
  reviewCount: number;
};

function ListingCard({ href, title, location, price, image, type, rating, reviewCount }: ListingCardProps) {
  return (
    <Link href={href} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="aspect-[4/3] bg-slate-100">
        {image ? (
          <img src={image} alt={title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EDFBFB] to-slate-100 text-[#327d81]">
            <CalendarDays className="h-10 w-10" />
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-[#327d81]/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#327d81]">{type}</span>
          {reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {rating.toFixed(1)}
            </span>
          )}
        </div>
        <h2 className="mt-4 line-clamp-2 text-lg font-bold text-slate-950">{title}</h2>
        {location && (
          <p className="mt-2 flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-4 w-4" />
            {location}
          </p>
        )}
        <p className="mt-4 text-sm font-semibold text-slate-900">From {currency(price)}</p>
      </div>
    </Link>
  );
}

export default async function HostProfilePage({ params }: { params: { id: string } }) {
  const host = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      role: true,
      partner: true,
      experiences: {
        where: {
          status: 'ACTIVE',
          isDeactivated: false,
        },
        orderBy: { createdAt: 'desc' },
        take: 9,
        include: {
          country: { select: { name: true } },
          location: { select: { name: true } },
          media: { select: { url: true, type: true }, take: 4 },
          reviews: { select: { rating: true, comment: true, createdAt: true } },
          packages: { select: { pricePerPerson: true }, orderBy: { pricePerPerson: 'asc' }, take: 1 },
        },
      },
      events: {
        where: {
          status: 'ACTIVE',
          isDeactivated: false,
        },
        orderBy: { dateTime: 'asc' },
        take: 9,
        include: {
          location: { select: { name: true, country: { select: { name: true } } } },
          media: { select: { url: true, type: true }, take: 4 },
          reviews: { select: { rating: true, comment: true, createdAt: true } },
        },
      },
    },
  });

  if (!host || host.role?.name !== 'HOST') {
    notFound();
  }

  const name = hostName(host);
  const experienceReviews = host.experiences.flatMap((experience) => experience.reviews);
  const eventReviews = host.events.flatMap((event) => event.reviews);
  const allReviews = [...experienceReviews, ...eventReviews];
  const rating = averageRating(allReviews);
  const listings = [
    ...host.experiences.map((experience) => ({
      id: experience.id,
      href: `/experiences/${experience.id}`,
      title: experience.title,
      type: 'Experience',
      location: [experience.location?.name, experience.country?.name].filter(Boolean).join(', '),
      price: experience.packages[0]?.pricePerPerson ?? experience.price,
      image: experience.media.find((media) => media.type === 'THUMBNAIL')?.url || experience.thumbnailUrl || experience.imageUrl || experience.media[0]?.url || null,
      rating: averageRating(experience.reviews),
      reviewCount: experience.reviews.length,
    })),
    ...host.events.map((event) => ({
      id: String(event.id),
      href: `/event/${event.id}`,
      title: event.title,
      type: 'Event',
      location: [event.location?.name, event.location?.country?.name].filter(Boolean).join(', '),
      price: event.price,
      image: event.media.find((media) => media.type === 'THUMBNAIL')?.url || event.thumbnailUrl || event.imageUrl || event.media[0]?.url || null,
      rating: averageRating(event.reviews),
      reviewCount: event.reviews.length,
    })),
  ];

  const latestReviews = allReviews
    .filter((review) => review.comment)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#f7f3ed]">
      <Navigation />
      <main className="px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <section className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-slate-950 text-white shadow-2xl">
          <div className="grid gap-8 p-8 md:grid-cols-[auto,1fr] md:p-10">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-[#327d81] text-4xl font-black">
              {host.profilePicture ? (
                <img src={host.profilePicture} alt={name} className="h-full w-full object-cover" />
              ) : (
                initials(name)
              )}
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-100">Hosted by</p>
              <h1 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">{name}</h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-200">
                {host.bio || host.partner?.experienceBackground || 'A verified Mindset Mingle host creating warm, local experiences for curious guests.'}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-2xl font-black">{listings.length}</p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">Live listings</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-2xl font-black">{allReviews.length}</p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">Reviews</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-2xl font-black">{rating ? rating.toFixed(1) : 'New'}</p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">Rating</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-2xl font-black">{host.partner?.city || 'Local'}</p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">Base</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-10 grid max-w-6xl gap-8 lg:grid-cols-[1fr,320px]">
          <div>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#327d81]">Book with confidence</p>
                <h2 className="mt-2 text-3xl font-black text-slate-950">Experiences and events by {name}</h2>
              </div>
            </div>

            {listings.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <ListingCard key={`${listing.type}-${listing.id}`} {...listing} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-600">
                This host does not have active listings yet.
              </div>
            )}
          </div>

          <aside className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-[#327d81]/10 p-3 text-[#327d81]">
                  <UserRound className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950">Host background</h3>
                  <p className="text-sm text-slate-500">{host.partner?.category || 'Local experience host'}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                {host.partner?.experienceBackground || 'This host has been approved by the Mindset Mingle team.'}
              </p>
              {host.partner?.website && (
                <a
                  href={host.partner.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex rounded-full border border-[#327d81] px-4 py-2 text-sm font-bold text-[#327d81] hover:bg-[#327d81] hover:text-white"
                >
                  Visit host link
                </a>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-bold text-slate-950">Recent reviews</h3>
              {latestReviews.length > 0 ? (
                <div className="mt-4 space-y-4">
                  {latestReviews.map((review, index) => (
                    <div key={`${review.createdAt.toISOString()}-${index}`} className="border-t border-slate-100 pt-4 first:border-t-0 first:pt-0">
                      <div className="mb-2 flex items-center gap-1 text-amber-500">
                        {Array.from({ length: review.rating }).map((_, starIndex) => (
                          <Star key={starIndex} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                      <p className="text-sm leading-6 text-slate-600">{review.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No written reviews yet.</p>
              )}
            </div>
          </aside>
        </section>
      </main>
      <Footer />
    </div>
  );
}
