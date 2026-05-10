import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Experiences | Mindset Mingle",
  description:
    "Explore unique year-round experiences curated by local hosts. From workshops and adventures to cultural activities - find your next memorable experience.",
  alternates: {
    canonical: "/experiences",
  },
  keywords: ["local experiences", "workshops", "adventures", "activities", "cultural experiences", "authentic travel"],
};

export default function ExperiencesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
