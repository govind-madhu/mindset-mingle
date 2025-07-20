
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navigation from "@/components/Navigation";

// Server component for country details
export default async function CountryPage({ params }: { params: { id: string } }) {
  const countryId = params.id;
  let country = null;
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/countries?id=${countryId}`, { cache: 'no-store' });
    if (res.ok) {
      country = await res.json();
    }
  } catch (e) {
    country = null;
  }

  if (!country) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Country Not Found</h1>
            <Link href="/" className="text-[#327d81] hover:text-[#2a6a6d]">Return to Home</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <Navigation />
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src={country.imageUrl || "/uploads/globe.svg"}
            alt={country.name}
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/80" />
        </div>
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-white leading-tight drop-shadow-lg">
            Discover {country.name}
            <span className="block text-[#327d81] mt-2 drop-shadow-md">Experience Authentic Culture</span>
          </h1>
          <p className="text-xl md:text-2xl mb-12 text-gray-100 max-w-3xl mx-auto leading-relaxed drop-shadow-md">
            {country.description || "Explore amazing experiences and destinations."}
          </p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
