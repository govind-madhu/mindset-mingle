import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Mindset Mingle - Connect Through Experiences",
  description: "Discover unique experiences and connect with like-minded travelers through Mindset Mingle.",
  keywords: ["travel", "experiences", "local connections", "tourism", "community"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} scroll-smooth`}>
      <body className="min-h-screen antialiased bg-gradient-to-br from-secondary via-background to-primary/10">
        <main className="relative">
          {children}
        </main>
      </body>
    </html>
  );
}
