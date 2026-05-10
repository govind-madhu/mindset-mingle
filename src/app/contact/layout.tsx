import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | Mindset Mingle",
  description:
    "Get in touch with Mindset Mingle. Questions about bookings, partnerships, or hosting? Reach us at mindsetmingle@gmail.com or +91 80756 43571.",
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

