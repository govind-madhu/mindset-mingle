"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";

export default function ExperienceDetailPage() {
  const { id } = useParams();
  const [experience, setExperience] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchExperience() {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`/api/experiences/${id}`);
        if (!res.ok) throw new Error("Failed to fetch experience");
        const data = await res.json();
        setExperience(data);
      } catch (e: any) {
        setError(e.message || "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchExperience();
  }, [id]);

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!experience) return <div className="p-8 text-center">No experience found.</div>;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-8">
        <div className="mb-6 relative h-64 w-full rounded-lg overflow-hidden">
          {experience.media && experience.media[0]?.url ? (
            <Image src={experience.media[0].url} alt={experience.title} fill className="object-cover" />
          ) : null}
        </div>
        <h1 className="text-3xl font-bold mb-2">{experience.title}</h1>
        <div className="flex items-center mb-4">
          <span className="text-yellow-400 mr-2">★</span>
          <span className="text-gray-700 font-medium">{experience.rating || 0}</span>
        </div>
        <p className="text-gray-700 mb-4">{experience.description}</p>
        <div className="flex flex-wrap gap-4 mb-4">
          <span className="bg-gray-100 px-3 py-1 rounded text-sm text-gray-600">Price: ${experience.price}</span>
          <span className="bg-gray-100 px-3 py-1 rounded text-sm text-gray-600">Location: {typeof experience.location === 'string' ? experience.location : (experience.location?.name || experience.locationId || "-")}</span>
          <span className="bg-gray-100 px-3 py-1 rounded text-sm text-gray-600">Category: {typeof experience.category === 'string' ? experience.category : (experience.category?.name || "-")}</span>
          <span className="bg-gray-100 px-3 py-1 rounded text-sm text-gray-600">Duration: {experience.duration}</span>
        </div>
        {experience.host && (
          <div className="mb-4">
            <span className="font-semibold">Host:</span> {experience.host.firstName} {experience.host.lastName}
          </div>
        )}
        {/* Add more fields as needed */}
      </div>
    </div>
  );
}
