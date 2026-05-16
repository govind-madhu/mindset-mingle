import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Mindset Mingle connects curious travelers with real local hosts, warm cultural experiences, and simple booking without confusion.",
  alternates: {
    canonical: "/about",
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
