import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | Mindset Mingle",
  description:
    "Discover curated events, local experiences, and creative gatherings with Mindset Mingle. Connect with passionate hosts and find meaningful things to do near you.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

