import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://www.mindsetmingle.com";
  const now = new Date();

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/events`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/experiences`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
  ];
}

